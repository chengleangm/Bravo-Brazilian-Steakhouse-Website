import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'

export default defineConfig([
  ...nextVitals,
  // Existing UI patterns predate the React 19 compiler rules. Keep them visible
  // as warnings during the hosting migration; do not suppress new server checks.
  { files: ['app/admin/components/AdminLayout.tsx'], rules: { 'react-hooks/static-components': 'warn' } },
  { files: ['app/components/Header.tsx'], rules: { 'react-hooks/set-state-in-effect': 'warn' } },
  { files: ['app/admin/page.tsx'], rules: { '@next/next/no-html-link-for-pages': 'warn' } },
  { files: ['app/catering/page.tsx'], rules: { 'react/no-unescaped-entities': 'warn' } },
  globalIgnores(['.next/**', 'backups/**', '.migration-tests/**', 'next-env.d.ts']),
])
