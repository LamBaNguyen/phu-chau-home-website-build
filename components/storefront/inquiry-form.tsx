'use client'

import { useState } from 'react'

export function InquiryForm({ productId, productName }: { productId?: string; productName?: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    setStatus('sending')
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, productId, productName }),
      })
      if (!response.ok) throw new Error('Request failed')
      setStatus('sent')
      form.reset()
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="inquiry-form" onSubmit={submit}>
      <label>Họ và tên<input name="fullName" autoComplete="name" required minLength={2} maxLength={120} placeholder="Tên của bạn" /></label>
      <label>Số điện thoại<input name="phone" type="tel" autoComplete="tel" required minLength={7} maxLength={30} placeholder="Số điện thoại liên hệ" /></label>
      <label>Email <span>(không bắt buộc)</span><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="name@email.com" /></label>
      <label>Bạn đang quan tâm điều gì?<textarea name="message" maxLength={5000} rows={3} placeholder="Chia sẻ nhu cầu hoặc không gian bạn đang hoàn thiện" /></label>
      <button className="button button-dark" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Đang gửi…' : 'Gửi yêu cầu tư vấn'}</button>
      {status === 'sent' && <p className="form-feedback" role="status">Cảm ơn bạn. Phú Châu Home đã nhận được yêu cầu.</p>}
      {status === 'error' && <p className="form-feedback form-error" role="alert">Chưa thể gửi yêu cầu lúc này. Vui lòng thử lại sau.</p>}
      <p className="form-privacy">Thông tin chỉ được sử dụng để liên hệ tư vấn theo yêu cầu của bạn.</p>
    </form>
  )
}
