import kk from './kk.json' with { type: 'json' }
import en from './en.json' with { type: 'json' }
const messages = { kk, en }
export function translate(lang, key) {
  const book = messages[lang]
  return book && Object.hasOwn(book, key) ? book[key] : key
}
