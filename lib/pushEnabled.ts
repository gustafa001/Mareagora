/**
 * Alertas de maré baixa (web push). Pausados por padrão.
 *
 * Para religar: NEXT_PUBLIC_PUSH_ENABLED=true na Vercel (com novo deploy) e o
 * bloco `schedule` de .github/workflows/push-notify.yml. As inscrições já
 * feitas continuam salvas no Supabase.
 */
export const PUSH_ENABLED = process.env.NEXT_PUBLIC_PUSH_ENABLED === 'true';
