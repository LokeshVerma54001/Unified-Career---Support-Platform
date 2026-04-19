// Script to download PDF.js worker file
import https from 'https'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const pdfjsVersion = '5.4.394'
const workerUrl = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.mjs`
const publicDir = path.join(__dirname, '..', 'public')
const workerPath = path.join(publicDir, 'pdf.worker.min.mjs')

// Create public directory if it doesn't exist
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true })
}

// Download the worker file
const file = fs.createWriteStream(workerPath)
https.get(workerUrl, (response) => {
  if (response.statusCode === 200) {
    response.pipe(file)
    file.on('finish', () => {
      file.close()
      console.log('PDF.js worker downloaded successfully to public folder')
    })
  } else {
    console.error(`Failed to download worker: ${response.statusCode}`)
    process.exit(1)
  }
}).on('error', (err) => {
  console.error(`Error downloading worker: ${err.message}`)
  process.exit(1)
})


