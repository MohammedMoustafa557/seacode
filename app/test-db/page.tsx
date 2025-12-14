'use client' // مهم جداً عشان useEffect تشتغل

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function TestPage() {
  const [status, setStatus] = useState('Checking connection...')

  useEffect(() => {
    async function checkConnection() {
      // بنجرب نقرأ أي حاجة من الداتابيز، مثلاً جدول المستخدمين
      const { data, error } = await supabase.from('users').select('count')
      
      if (error) {
        console.error(error)
        setStatus('❌ Connection Failed: ' + error.message)
      } else {
        setStatus('✅ Connected Successfully to Supabase!')
        console.log('Supabase Response:', data)
      }
    }

    checkConnection()
  }, [])

  return (
    <div className="p-10 text-xl font-bold">
      {status}
    </div>
  )
}