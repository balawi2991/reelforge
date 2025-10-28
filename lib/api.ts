const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export async function createJob(data: {
  inputMode: string;
  text: string;
  options: {
    voiceId: string;
    lengthSec: number;
    imageSource: string;
    scriptStyle: string;
    captions: boolean;
    watermark: boolean;
  };
}) {
  const response = await fetch(`${API_BASE_URL}/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error('Failed to create job');
  }

  return response.json();
}

export async function getJobStatus(jobId: string) {
  const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`);

  if (!response.ok) {
    throw new Error('Failed to get job status');
  }

  return response.json();
}

export async function generateScript(prompt: string, targetLengthSec: number, style: string) {
  const response = await fetch(`${API_BASE_URL}/script/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, targetLengthSec, style }),
  });

  if (!response.ok) {
    throw new Error('Failed to generate script');
  }

  return response.json();
}

export async function generateMetadata(script: string) {
  const response = await fetch(`${API_BASE_URL}/metadata/title`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ script }),
  });

  if (!response.ok) {
    throw new Error('Failed to generate metadata');
  }

  return response.json();
}

export async function testConnections(providers: string[]) {
  const response = await fetch(`${API_BASE_URL}/settings/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ providers }),
  });

  if (!response.ok) {
    throw new Error('Failed to test connections');
  }

  return response.json();
}

export async function listJobs() {
  const response = await fetch(`${API_BASE_URL}/jobs`);

  if (!response.ok) {
    throw new Error('Failed to list jobs');
  }

  return response.json();
}
