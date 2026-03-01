# VerifiedMeasure V6 — Deployment & Smoke Tests

## Pre-Deploy Gate
```bash
npm run build
npx tsc --noEmit
```
Both must pass with 0 errors before pushing to Vercel.

## Smoke Tests

### Auth
- [ ] `/login` loads landing page
- [ ] Sign up creates account, redirects to `/select-project`
- [ ] Sign in with wrong password shows error
- [ ] Sign out redirects to `/login`
- [ ] Direct nav to `/select-project` while logged out → redirects to `/login`

### Project Selection
- [ ] `/select-project` shows user's assigned projects
- [ ] Clicking a project card navigates to `/app/[slug]/[verticalId]`
- [ ] User with no projects sees empty state

### Vertical Dashboard
- [ ] Dashboard loads with 200 preview rows
- [ ] Sensitive fields are masked (blurred) before unlock
- [ ] Checkbox selection works, UnlockBar appears
- [ ] Unlock with 0 credits shows error from RPC
- [ ] Unlock with sufficient credits: credits deducted, fields revealed, no double-charge on re-unlock
- [ ] VerticalSwitcher opens, search works, navigate to different vertical
- [ ] Drawer opens on row click, tabs render, locked state shows blur

### Security
- [ ] Verify `project_connections` is not accessible from browser devtools for non-members
- [ ] Verify RPC rejects unauthenticated calls
- [ ] Verify credit_ledger has no negative balance after failed unlock attempt

## Vercel Env Vars Required
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
