import dotenv from 'dotenv';

dotenv.config();

function required(name: string, value: string | undefined): string {
  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: required('DATABASE_URL', process.env.DATABASE_URL),
} as const;
