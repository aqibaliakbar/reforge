export type ProjectStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type PostType = 'educational' | 'story' | 'contrarian' | 'listicle' | 'personal';

export interface Project {
  id: string;
  user_id: string;
  youtube_url: string;
  title: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  project_id: string;
  status: JobStatus;
  progress: number;
  current_step: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface GeneratedPost {
  id: string;
  project_id: string;
  type: PostType;
  content: string;
  hook: string;
  cta: string;
  score: number;
  is_edited: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithJob extends Project {
  jobs: Job[];
}

export interface ProjectWithPosts extends Project {
  jobs: Job[];
  generated_posts: GeneratedPost[];
}

export interface QueueJobData {
  projectId: string;
  youtubeUrl: string;
  userId: string;
  jobId: string;
}

export interface AIGeneratedPost {
  type: PostType;
  hook: string;
  content: string;
  cta: string;
  score: number;
}

export const POST_TYPE_LABELS: Record<PostType, string> = {
  educational: 'Educational',
  story: 'Story',
  contrarian: 'Contrarian',
  listicle: 'Listicle',
  personal: 'Personal',
};

export const POST_TYPE_DESCRIPTIONS: Record<PostType, string> = {
  educational: 'Teaches something valuable from the content',
  story: 'Narrative format with personal angle',
  contrarian: 'Challenges conventional wisdom',
  listicle: 'Key takeaways in list format',
  personal: 'Reflective and opinion-based',
};
