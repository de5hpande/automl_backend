import type { Response } from "express";

// Sends the AI server's SSE stream to the browser, chunk by chunk, as it arrives.
// It never throws: once streaming has started we can't send a normal JSON error any more.
export const pipeSse = async (stream: ReadableStream<Uint8Array>, res: Response): Promise<void> => {
  res.status(200);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // tell proxies (e.g. nginx) not to hold the stream back
  res.flushHeaders(); // send the headers now, so the browser starts listening

  try {
    for await (const chunk of stream) {
      // If the browser has gone (tab closed), keep READING anyway:
      // the AI then finishes its step and saves it, so nothing is left half-done.
      if (!res.writableEnded && !res.destroyed) {
        res.write(chunk);
      }
    }
  } catch (err) {
    // The connection to the AI server broke in the middle of the stream
    console.error("AI stream interrupted:", err instanceof Error ? err.message : err);
    if (!res.writableEnded && !res.destroyed) {
      const data = JSON.stringify({
        code: "stream_interrupted",
        message: "The AI stream was interrupted. Please reload the project.",
      });
      res.write(`event: error\ndata: ${data}\n\n`);
    }
  } finally {
    res.end();
  }
};
