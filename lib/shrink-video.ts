import {
  ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, QUALITY_MEDIUM,
} from 'mediabunny'

// The short side, in pixels. The same size as the videos that came from Shopify
const SHORT_SIDE = 720

/**
 * Turn a video into a small MP4 without sound that plays in every browser. Phone videos are too big
 * for the shop, and iPhones record in a format that some browsers can't play. Runs in the browser.
 */
export async function shrinkVideo(file: File, onProgress: (done: number) => void): Promise<Blob> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  const track = await input.getPrimaryVideoTrack().catch(() => null)
  if (!track) throw new Error('This file isn’t a video that can be read. Try an MP4 or MOV.')

  const [width, height] = [await track.getDisplayWidth(), await track.getDisplayHeight()]
  const scale = Math.min(1, SHORT_SIDE / Math.min(width, height))
  const even = (size: number) => Math.round((size * scale) / 2) * 2 // the format needs even sizes

  const target = new BufferTarget()
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target }),
    video: {
      width: even(width),
      height: even(height),
      fit: 'fill',
      codec: 'avc',
      quality: QUALITY_MEDIUM,
      allowTransformationMetadata: false,
      forceTranscode: true,
    },
    audio: { discard: true },
    showWarnings: false,
  })
  if (!conversion.isValid) throw new Error('This browser can’t convert that video. Try the latest Chrome or Safari.')

  conversion.onProgress = onProgress
  await conversion.execute()
  return new Blob([target.buffer!], { type: 'video/mp4' })
}
