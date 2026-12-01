import { pageMetadata } from '../lib/siteConfig'

export const generateMetadata = () => pageMetadata('/location')

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
