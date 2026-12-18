import sanitizeHtml from 'sanitize-html'

export function sanitizeContent(value: string | null | undefined) {
  return sanitizeHtml(value ?? '', {
    allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'blockquote', 'h2', 'h3', 'h4', 'a'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
  })
}
