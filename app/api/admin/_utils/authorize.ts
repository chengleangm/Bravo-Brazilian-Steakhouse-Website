import { cookies } from 'next/headers'
import { validAdminSession } from '../../../lib/adminSession'

// Route-level checks also protect writes if middleware is bypassed.
export async function requireAdmin() {
  if (process.env.CONTENT_READ_ONLY === 'true') throw new Error('Content editing is paused for migration')
  if (!await validAdminSession((await cookies()).get('admin_session')?.value)) throw new Error('Unauthorized')
}
