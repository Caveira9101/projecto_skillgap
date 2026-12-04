import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

function extractCompanyName(row: any): string {
  if (!row) return '';
  const pd = row.profile_data && typeof row.profile_data === 'object' ? row.profile_data : {};
  return (
    String(
      pd.commercialName ||
        pd.companyName ||
        pd.company_name ||
        pd.tradeName ||
        pd.officialName ||
        pd.legalName ||
        pd.name ||
        row.company_name ||
        row.commercial_name ||
        row.name ||
        ''
    ).trim()
  );
}

function extractAvatarUrl(row: any): string | null {
  if (!row) return null;
  const candidate =
    row.avatar_url ||
    row.photo_url ||
    row.profile_photo_url ||
    row.image_url ||
    row.picture ||
    null;
  return typeof candidate === 'string' && candidate.trim().length > 0 ? candidate.trim() : null;
}

export async function GET() {
  const admin = getAdminClient();
  if (!admin) {
    return NextResponse.json({ candidates: [], companies: [] }, { status: 200 });
  }

  try {
    const [
      indRes,
      candRes,
      appsRes,
      bcpRes,
      compRes
    ] = await Promise.all([
      admin.from('individual_profiles').select('*').limit(500),
      admin.from('candidates').select('*').limit(500),
      admin
        .from('job_applications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500),
      admin.from('business_company_profiles').select('*').limit(300),
      admin.from('companies').select('*').limit(300)
    ]);

    const roleByCandidate = new Map<string, string>();
    const nameFromApps = new Map<string, string>();
    const avatarFromApps = new Map<string, string>();

    if (Array.isArray(appsRes.data)) {
      for (const a of appsRes.data as any[]) {
        const cid = String(a.candidate_id || a.user_id || '');
        if (!cid) continue;
        if (a.job_title && !roleByCandidate.has(cid)) {
          roleByCandidate.set(cid, String(a.job_title));
        }
        const appName = String(a.candidate_name || a.full_name || a.name || '').trim();
        if (appName && !nameFromApps.has(cid)) {
          nameFromApps.set(cid, appName);
        }
        const appAvatar = extractAvatarUrl(a);
        if (appAvatar && !avatarFromApps.has(cid)) {
          avatarFromApps.set(cid, appAvatar);
        }
      }
    }

    const candidatesMap = new Map<
      string,
      { userId: string; name: string; roleTitle: string; avatarUrl: string | null }
    >();

    if (Array.isArray(candRes.data)) {
      for (const c of candRes.data as any[]) {
        const cid = String(c.user_id || c.id || '');
        if (!cid) continue;
        const fullName = String(
          c.full_name ||
            [c.first_name, c.last_name].filter(Boolean).join(' ') ||
            c.name ||
            nameFromApps.get(cid) ||
            ''
        ).trim();
        candidatesMap.set(cid, {
          userId: cid,
          name: fullName,
          roleTitle:
            roleByCandidate.get(cid) ||
            String(c.target_role || c.headline || c.title || '').trim(),
          avatarUrl: extractAvatarUrl(c) || avatarFromApps.get(cid) || null
        });
      }
    }

    if (Array.isArray(indRes.data)) {
      for (const p of indRes.data as any[]) {
        const cid = String(p.user_id || p.id || '');
        if (!cid) continue;
        const existing = candidatesMap.get(cid);
        const fullName = String(
          p.full_name ||
            [p.first_name, p.last_name].filter(Boolean).join(' ') ||
            p.name ||
            existing?.name ||
            nameFromApps.get(cid) ||
            ''
        ).trim();
        candidatesMap.set(cid, {
          userId: cid,
          name: fullName,
          roleTitle:
            roleByCandidate.get(cid) ||
            String(p.target_role || p.headline || existing?.roleTitle || '').trim(),
          avatarUrl: extractAvatarUrl(p) || existing?.avatarUrl || avatarFromApps.get(cid) || null
        });
      }
    }

    for (const [cid, appName] of nameFromApps.entries()) {
      if (!candidatesMap.has(cid)) {
        candidatesMap.set(cid, {
          userId: cid,
          name: appName,
          roleTitle: roleByCandidate.get(cid) || '',
          avatarUrl: avatarFromApps.get(cid) || null
        });
      }
    }

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const { data: usersPage } = await admin.auth.admin.listUsers({ perPage: 500 });
        const usersList = usersPage?.users || [];
        for (const u of usersList) {
          const existing = candidatesMap.get(u.id);
          const metaName = String(
            u.user_metadata?.full_name ||
              u.user_metadata?.name ||
              u.email?.split('@')[0] ||
              ''
          ).trim();
          const metaAvatar =
            typeof u.user_metadata?.avatar_url === 'string' && u.user_metadata.avatar_url.trim()
              ? u.user_metadata.avatar_url.trim()
              : null;

          if (existing) {
            if (!existing.name && metaName) existing.name = metaName;
            if (!existing.avatarUrl && metaAvatar) existing.avatarUrl = metaAvatar;
          } else if (metaName) {
            candidatesMap.set(u.id, {
              userId: u.id,
              name: metaName,
              roleTitle: roleByCandidate.get(u.id) || '',
              avatarUrl: metaAvatar
            });
          }
        }
      } catch {
        // Ignora se listUsers não estiver disponível
      }
    }

    const companiesMap = new Map<
      string,
      { userId: string; companyId: string; name: string; logoUrl: string | null }
    >();

    if (Array.isArray(compRes.data)) {
      for (const comp of compRes.data as any[]) {
        const ownerId = String(comp.owner_id || comp.user_id || '');
        const compId = String(comp.id || '');
        const resolvedName = extractCompanyName(comp);
        const resolvedLogo =
          (typeof comp.logo_url === 'string' && comp.logo_url.trim()) ||
          extractAvatarUrl(comp) ||
          null;

        const key = ownerId || compId;
        if (!key) continue;
        companiesMap.set(key, {
          userId: ownerId,
          companyId: compId,
          name: resolvedName,
          logoUrl: resolvedLogo
        });
      }
    }

    if (Array.isArray(bcpRes.data)) {
      for (const bcp of bcpRes.data as any[]) {
        const uid = String(bcp.user_id || bcp.owner_id || '');
        const compId = String(bcp.company_id || '');
        const key = uid || compId;
        if (!key) continue;
        const existing = companiesMap.get(key);
        const resolvedName = extractCompanyName(bcp) || existing?.name || '';
        const resolvedLogo =
          (typeof bcp.logo_url === 'string' && bcp.logo_url.trim()) ||
          extractAvatarUrl(bcp) ||
          existing?.logoUrl ||
          null;

        companiesMap.set(key, {
          userId: uid || existing?.userId || '',
          companyId: compId || existing?.companyId || '',
          name: resolvedName,
          logoUrl: resolvedLogo
        });
      }
    }

    return NextResponse.json(
      {
        candidates: Array.from(candidatesMap.values()),
        companies: Array.from(companiesMap.values())
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ candidates: [], companies: [] }, { status: 200 });
  }
}