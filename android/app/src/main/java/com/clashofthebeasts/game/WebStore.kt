package com.clashofthebeasts.game

import android.content.Context
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.FileNotFoundException
import java.io.InputStream

/**
 * The game's files, all inside the APK (chủ game 21/12: one full APK per version, nothing downloaded while playing).
 *
 * The page keeps the address of the live site (https://clashofthebeasts.vercel.app), so the game's own calls to the
 * server (/_serverFn, /api/) are same-origin and need no CORS change; every other file is answered from assets/web.
 * Every page address is answered with the same page, _shell.html (the game runs in the browser: SPA build), and the
 * router inside it shows the screen. The Google fonts the page asks for are answered with the copy in assets/web/fonts-gf.
 * New version = new APK, installed over the old one.
 */
class WebStore(private val context: Context) {
    companion object {
        const val HOST = "clashofthebeasts.vercel.app"
        const val ORIGIN = "https://$HOST"
        private const val SHELL = "web/_shell.html"
        private const val FONTS_CSS = "web/fonts-gf/fonts.css"
        private val FONT_HOSTS = setOf("fonts.googleapis.com", "fonts.gstatic.com")
        /** Platform scripts the game does not need and that must not reach the network. */
        private val DEAD_HOSTS = setOf("grok.com")
        private val TYPES = mapOf(
            "html" to "text/html", "js" to "text/javascript", "mjs" to "text/javascript", "css" to "text/css",
            "json" to "application/json", "webmanifest" to "application/manifest+json", "txt" to "text/plain",
            "svg" to "image/svg+xml", "png" to "image/png", "jpg" to "image/jpeg", "jpeg" to "image/jpeg",
            "webp" to "image/webp", "gif" to "image/gif", "ico" to "image/x-icon", "avif" to "image/avif",
            "mp3" to "audio/mpeg", "m4a" to "audio/mp4", "ogg" to "audio/ogg", "wav" to "audio/wav",
            "webm" to "video/webm", "mp4" to "video/mp4", "woff" to "font/woff", "woff2" to "font/woff2",
            "ttf" to "font/ttf", "otf" to "font/otf", "wasm" to "application/wasm", "data" to "application/octet-stream",
        )
        private val TEXT = setOf("text/html", "text/javascript", "text/css", "application/json", "text/plain", "image/svg+xml", "application/manifest+json")
        private val RANGE = Regex("bytes=(\\d*)-(\\d*)")
    }

    private fun typeOf(path: String): String = TYPES[path.substringAfterLast('.', "").lowercase()] ?: "application/octet-stream"

    fun intercept(request: WebResourceRequest): WebResourceResponse? {
        if (request.method != "GET") return null
        val url = request.url
        val host = url.host ?: return null
        if (host in DEAD_HOSTS) return empty(404)
        if (host == "fonts.googleapis.com") return asset(FONTS_CSS, "text/css") ?: empty(404)
        if (host in FONT_HOSTS) return empty(404)
        if (host != HOST) return null
        val path = url.path ?: "/"
        // Server calls (accounts, friends, rooms, matchmaking, notes) always go to the live server.
        if (path.startsWith("/_serverFn") || path.startsWith("/api/")) return null
        // The platform's own files: not part of the app, never the network.
        if (path == "/sw.js" || path == "/offline-files.json" || path.startsWith("/__")) return empty(404)
        val name = "web$path"
        if (path != "/" && !path.endsWith("/")) {
            val range = request.requestHeaders.entries.firstOrNull { it.key.equals("Range", true) }?.value
            file(name, typeOf(path), range)?.let { return it }
        }
        // A page address: the page every screen starts from.
        if (request.isForMainFrame) return asset(SHELL, "text/html") ?: empty(404)
        return empty(404)
    }

    private fun respond(status: Int, type: String, body: InputStream, extra: Map<String, String> = emptyMap()): WebResourceResponse {
        // The files never change inside one APK, so the page may keep every picture and sound it has already read: a screen
        // opened again shows them at once instead of asking for each one again (no-cache made every return to a screen wait).
        // The page itself and the empty answers are not kept.
        val keep = status in 200..206 && type != "text/html" && type != "text/plain"
        val headers = mutableMapOf("Access-Control-Allow-Origin" to "*", "Cache-Control" to if (keep) "public, max-age=31536000, immutable" else "no-cache")
        headers.putAll(extra)
        val reason = when (status) { 200 -> "OK"; 206 -> "Partial Content"; 404 -> "Not Found"; else -> "OK" }
        return WebResourceResponse(type, if (type in TEXT) "utf-8" else null, status, reason, headers, body)
    }

    private fun empty(status: Int) = respond(status, "text/plain", ByteArrayInputStream(ByteArray(0)))

    private fun asset(name: String, type: String): WebResourceResponse? = try {
        respond(200, type, context.assets.open(name))
    } catch (_: FileNotFoundException) {
        null
    }

    /** A file in the APK, whole or the part a sound or video asks for. */
    private fun file(name: String, type: String, range: String?): WebResourceResponse? {
        val size = try {
            // Media and pictures are stored uncompressed, so the size is known without reading the file.
            context.assets.openFd(name).use { it.length }
        } catch (_: FileNotFoundException) {
            // Stored compressed (text), or not here at all.
            try {
                context.assets.open(name).use { it.readBytes().size.toLong() }
            } catch (_: Exception) {
                return null
            }
        } catch (_: Exception) {
            return null
        }
        val match = range?.let { RANGE.find(it) }
        if (match != null && size > 0) {
            val (a, b) = match.destructured
            val start = a.toLongOrNull() ?: 0L
            val end = minOf(b.toLongOrNull() ?: (size - 1), size - 1)
            if (start <= end) {
                val stream = context.assets.open(name)
                var skipped = 0L
                while (skipped < start) {
                    val got = stream.skip(start - skipped)
                    if (got <= 0) break
                    skipped += got
                }
                val part = ByteArray((end - start + 1).toInt())
                var read = 0
                while (read < part.size) {
                    val got = stream.read(part, read, part.size - read)
                    if (got < 0) break
                    read += got
                }
                stream.close()
                return respond(206, type, ByteArrayInputStream(part, 0, read), mapOf(
                    "Content-Range" to "bytes $start-$end/$size",
                    "Accept-Ranges" to "bytes",
                    "Content-Length" to read.toString(),
                ))
            }
        }
        return try {
            respond(200, type, context.assets.open(name), mapOf("Accept-Ranges" to "bytes", "Content-Length" to size.toString()))
        } catch (_: Exception) {
            null
        }
    }
}
