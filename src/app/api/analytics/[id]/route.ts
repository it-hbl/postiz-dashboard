import { NextResponse } from 'next/server';

const API_BASE = 'https://api.postiz.com/public/v1';
const API_KEY = process.env.POSTIZ_API_KEY || '9dac78ddc380e2dc5b95e078ffceaca64f29f8b69747041809384b2e62ac78f8';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const res = await fetch(`${API_BASE}/analytics/${params.id}`, {
    headers: { Authorization: API_KEY },
    cache: 'no-store',
  });
  const data = await res.json();
  return NextResponse.json(data);
}
