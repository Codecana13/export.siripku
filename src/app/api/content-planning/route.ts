import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const projectSchema = z.object({
  keyword: z.string().trim().min(2).max(200),
  product: z.string().trim().min(2).max(200),
  targetArea: z.string().trim().min(2).max(120),
  language: z.string().trim().regex(/^[a-z]{2}(-[A-Z]{2})?$/).default('en'),
  audience: z.string().trim().max(500).optional().or(z.literal('')),
  businessGoal: z.string().trim().max(500).optional().or(z.literal('')),
  internalExperience: z.string().trim().max(5000).optional().or(z.literal('')),
});

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.from('content_projects')
      .select('id, keyword, product, target_area, language, status, created_at, updated_at')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Content planning list failed:', error.message);
      return NextResponse.json({ error: 'Unable to load content projects' }, { status: 500 });
    }
    return NextResponse.json({ projects: data ?? [] });
  } catch (error) {
    console.error('Content planning list error:', error);
    return NextResponse.json({ error: 'Unable to load content projects' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = projectSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: 'Invalid project input', details: parsed.error.flatten() }, { status: 400 });

    const supabase = await createServerSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const { data, error } = await supabase.from('content_projects').insert({
      keyword: parsed.data.keyword, product: parsed.data.product, target_area: parsed.data.targetArea,
      language: parsed.data.language, audience: parsed.data.audience || null,
      business_goal: parsed.data.businessGoal || null, internal_experience: parsed.data.internalExperience || null,
      created_by: userData.user.id, status: 'input_submitted',
    }).select('id, keyword, product, target_area, language, audience, business_goal, internal_experience, status, created_at, updated_at').single();
    if (error) {
      console.error('Content planning create failed:', error.message);
      return NextResponse.json({ error: 'Unable to create content project' }, { status: 500 });
    }
    return NextResponse.json({ project: data }, { status: 201 });
  } catch (error) {
    console.error('Content planning create error:', error);
    return NextResponse.json({ error: 'Unable to create content project' }, { status: 500 });
  }
}
