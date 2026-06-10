-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Projects table
create table public.projects (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  youtube_url text not null,
  title text,
  status text default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')) not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Jobs table
create table public.jobs (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  status text default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')) not null,
  progress integer default 0 check (progress >= 0 and progress <= 100) not null,
  current_step text,
  error_message text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Generated posts table
create table public.generated_posts (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  type text check (type in ('educational', 'story', 'contrarian', 'listicle', 'personal')) not null,
  content text not null,
  hook text not null,
  cta text not null,
  score integer default 0 check (score >= 0 and score <= 100),
  is_edited boolean default false,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- RLS Policies
alter table public.projects enable row level security;
alter table public.jobs enable row level security;
alter table public.generated_posts enable row level security;

-- Projects: users can only see their own
create policy "Users can view own projects" on public.projects
  for select using (auth.uid() = user_id);

create policy "Users can insert own projects" on public.projects
  for insert with check (auth.uid() = user_id);

create policy "Users can update own projects" on public.projects
  for update using (auth.uid() = user_id);

create policy "Users can delete own projects" on public.projects
  for delete using (auth.uid() = user_id);

-- Jobs: users can see jobs for their projects
create policy "Users can view own jobs" on public.jobs
  for select using (
    exists (
      select 1 from public.projects
      where projects.id = jobs.project_id
      and projects.user_id = auth.uid()
    )
  );

-- Generated posts: users can see/update posts for their projects
create policy "Users can view own posts" on public.generated_posts
  for select using (
    exists (
      select 1 from public.projects
      where projects.id = generated_posts.project_id
      and projects.user_id = auth.uid()
    )
  );

create policy "Users can update own posts" on public.generated_posts
  for update using (
    exists (
      select 1 from public.projects
      where projects.id = generated_posts.project_id
      and projects.user_id = auth.uid()
    )
  );

-- Service role policies (for worker)
create policy "Service role can manage all jobs" on public.jobs
  for all using (auth.role() = 'service_role');

create policy "Service role can manage all posts" on public.generated_posts
  for all using (auth.role() = 'service_role');

create policy "Service role can manage all projects" on public.projects
  for all using (auth.role() = 'service_role');

-- Trigger to update updated_at
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_projects_updated_at before update on public.projects
  for each row execute function update_updated_at_column();

create trigger update_jobs_updated_at before update on public.jobs
  for each row execute function update_updated_at_column();

create trigger update_generated_posts_updated_at before update on public.generated_posts
  for each row execute function update_updated_at_column();

-- Indexes for performance
create index idx_projects_user_id on public.projects(user_id);
create index idx_projects_created_at on public.projects(created_at desc);
create index idx_jobs_project_id on public.jobs(project_id);
create index idx_generated_posts_project_id on public.generated_posts(project_id);
