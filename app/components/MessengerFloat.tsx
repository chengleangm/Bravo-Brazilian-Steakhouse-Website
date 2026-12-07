'use client'

import { useEffect, useState } from 'react'
import { getContactChannels } from '../lib/contactChannels'
import { useBusinessInformation } from '../lib/useBusinessInformation'

export function MessengerFloat() {
  const [visible, setVisible] = useState(false)
  const { information, loadFailed } = useBusinessInformation()
  const { messengerHref } = getContactChannels(information)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 150)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (loadFailed) return null

  return (
    <a
      href={messengerHref}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on Messenger"
      className={`fixed bottom-6 right-5 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-[#fd850b] text-white shadow-[0_8px_32px_rgba(253,133,11,0.5)] transition-all duration-300 hover:scale-110 hover:shadow-[0_12px_48px_rgba(253,133,11,0.65)] sm:bottom-8 sm:right-6 sm:h-14 sm:w-14 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      <i className="fa-brands fa-facebook-messenger text-[1.35rem] sm:text-[1.6rem]" aria-hidden="true" />
    </a>
  )
}
