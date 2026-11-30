import https from 'https'

const url = 'https://tcfsansdfhopbkpgxrdi.supabase.co/rest/v1/'

https.get(url, (res) => {
  console.log('HTTP Status Code:', res.statusCode)
}).on('error', (e) => {
  console.error('Connection Error:', e.message)
})
