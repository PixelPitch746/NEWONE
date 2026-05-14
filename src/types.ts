export interface Era {
  id: string;
  name: string;
  description: string;
  prompt: string;
  year: string;
  icon?: string;
  color: string;
}

export type Scene = 'camera' | 'review' | 'adjust' | 'processing' | 'result';
