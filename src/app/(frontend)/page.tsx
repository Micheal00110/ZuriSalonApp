import App from '@/App'
import { Directory } from '@/components/zuri-public'

export const dynamic = 'force-static'

export default function HomePage() {
  return <App catalog={<Directory />} />
}
