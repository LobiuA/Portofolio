import * as React from "react"
import { useEffect, useRef, useSyncExternalStore } from "react"

// Replaces Framer's static-renderer flag: reduced motion makes the badge static,
// the physics loop and drag interaction are switched off instead.
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"
function subscribeReducedMotion(onChange: () => void) {
    const mq = window.matchMedia(REDUCED_MOTION_QUERY)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
}
function getReducedMotion(): boolean {
    return window.matchMedia(REDUCED_MOTION_QUERY).matches
}
function useReducedMotion(): boolean {
    return useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false)
}

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type ImageValue = { src?: string; srcSet?: string; alt?: string } | undefined
type FontValue =
    | { fontFamily?: string; fontWeight?: number | string; fontStyle?: string }
    | undefined

export interface LanyardProps {
    background: "Color" | "Gradient" | "Image" | "Video"
    backgroundColor: string
    backgroundColor2: string
    backgroundImage?: ImageValue
    // grayscale relief of the background material, same framing as backgroundImage
    backgroundHeight?: ImageValue
    backgroundVideo?: string
    imageOverlay: number
    showPhoto: boolean
    photoSource: "Image" | "Video"
    photo?: ImageValue
    photoVideo?: string
    photoStyle: "Color" | "Mono"
    name: string
    role: string
    tag: string
    company: string
    logo?: ImageValue
    topRight: string
    footer: string
    backText: string
    textColor: string
    accentColor: string
    tagTextColor: string
    nameFont?: FontValue
    labelFont?: FontValue
    edgeColor: string
    strapColor: string
    strapText: string
    strapTextColor: string
    clipFinish: "Silver" | "Gunmetal" | "Gold" | "Black"
    cardSize: number
    cardPosition: number
    anchorX: number
    gravity: number
    damping: number
    pullRange: number
    idleMotion: boolean
    dropIn: boolean
    lightAngle: number
    lightIntensity: number
    gloss: number
    cardTone: "Natural" | "Filmic"
    shadow: boolean
    shadowOpacity: number
    style?: React.CSSProperties
}

const DEFAULT_PHOTO =
    "https://framerusercontent.com/images/HdV3Iv6QFKRqRJPuHoD5Wa9iGs.jpg"

const DEFAULTS: LanyardProps = {
    background: "Gradient",
    backgroundColor: "#141414",
    backgroundColor2: "#2E2E2E",
    imageOverlay: 0.25,
    showPhoto: true,
    photoSource: "Image",
    photoStyle: "Mono",
    name: "Alex Morgan",
    role: "Product Designer",
    tag: "Speaker",
    company: "Northfield",
    topRight: "SEP 24 2026",
    footer: "NORTHFIELD.CONF",
    backText: "Access pass. If found, please return it to the front desk.",
    textColor: "#FFFFFF",
    accentColor: "#E4FF5A",
    tagTextColor: "#111111",
    edgeColor: "#3A3A3A",
    strapColor: "#161616",
    strapText: "NORTHFIELD CONF 2026",
    strapTextColor: "#F2F2F2",
    clipFinish: "Silver",
    cardSize: 46,
    cardPosition: 52,
    anchorX: 50,
    gravity: 1,
    damping: 0.35,
    pullRange: 0.6,
    idleMotion: true,
    dropIn: true,
    lightAngle: -35,
    lightIntensity: 1,
    gloss: 0.65,
    cardTone: "Natural",
    shadow: true,
    shadowOpacity: 0.3,
}

// ─────────────────────────────────────────────────────────────────────────────
// World constants (1 unit = card height)
// ─────────────────────────────────────────────────────────────────────────────

const CARD_W = 0.72
const CARD_H = 1
const CARD_T = 0.016
const CARD_R = 0.05
const HOLE_Y = CARD_H / 2 - 0.062
const HOLE_R = 0.026
const RING_R = 0.06 // split ring radius
const RING_WIRE = 0.0075
const CRIMP_EYE = 0.064 // strap end → eye of the metal crimp
const EDGE_MARGIN = 0.035 // how close the badge may be dragged to the component's edges
const CLIP_LEN = CRIMP_EYE + RING_R * 2 + HOLE_R - RING_WIRE // strap end → card hole centre
const STRAP_W = 0.1
const ROPE_NODES = 14
const FOV = (30 * Math.PI) / 180
const STEP = 1 / 180
const ITER = 14
// Card artwork is laid out in a 1024 × 1422 coordinate space and rasterised at TEX_SCALE×
const TEX_W = 1024
const TEX_H = Math.round(TEX_W / CARD_W) // 1422
function textureScale() {
    if (typeof window === "undefined") return 2
    const coarse = window.matchMedia?.("(pointer: coarse)").matches
    return coarse || window.innerWidth < 1024 ? 1 : 2
}

// ─────────────────────────────────────────────────────────────────────────────
// Small vector helpers
// ─────────────────────────────────────────────────────────────────────────────

type V3 = [number, number, number]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
]
const len = (a: V3) => Math.hypot(a[0], a[1], a[2])
const norm = (a: V3): V3 => {
    const l = len(a) || 1
    return [a[0] / l, a[1] / l, a[2] / l]
}
function rotateAround(v: V3, axis: V3, ang: number): V3 {
    const c = Math.cos(ang)
    const s = Math.sin(ang)
    const k = axis
    const kxv = cross(k, v)
    const kdv = dot(k, v)
    return [
        v[0] * c + kxv[0] * s + k[0] * kdv * (1 - c),
        v[1] * c + kxv[1] * s + k[1] * kdv * (1 - c),
        v[2] * c + kxv[2] * s + k[2] * kdv * (1 - c),
    ]
}

function frameMatrix(x: V3, y: V3, z: V3, o: V3, s = 1): Float32Array {
    return new Float32Array([
        x[0] * s,
        x[1] * s,
        x[2] * s,
        0,
        y[0] * s,
        y[1] * s,
        y[2] * s,
        0,
        z[0] * s,
        z[1] * s,
        z[2] * s,
        0,
        o[0],
        o[1],
        o[2],
        1,
    ])
}

// ─────────────────────────────────────────────────────────────────────────────
// Colour parsing (any CSS colour → linear-ish rgb 0..1)
// ─────────────────────────────────────────────────────────────────────────────

let colorCtx: CanvasRenderingContext2D | null = null
function parseColor(c: string, fallback: V3 = [0.5, 0.5, 0.5]): V3 {
    if (typeof document === "undefined") return fallback
    if (!colorCtx) {
        const cv = document.createElement("canvas")
        cv.width = cv.height = 1
        colorCtx = cv.getContext("2d", { willReadFrequently: true })
    }
    if (!colorCtx) return fallback
    colorCtx.clearRect(0, 0, 1, 1)
    colorCtx.fillStyle = "#000"
    colorCtx.fillStyle = c
    colorCtx.fillRect(0, 0, 1, 1)
    const d = colorCtx.getImageData(0, 0, 1, 1).data
    return [d[0] / 255, d[1] / 255, d[2] / 255]
}

// ─────────────────────────────────────────────────────────────────────────────
// Card design (2D canvas → texture)
// ─────────────────────────────────────────────────────────────────────────────

function loadImage(src?: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        if (!src || typeof Image === "undefined") return resolve(null)
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.decoding = "async"
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = src
    })
}

// Local artwork goes through Next's image optimizer: the same picture at a
// fraction of the transfer size. The source file is served untouched elsewhere.
function optimized(src: string | undefined, width: number) {
    return src?.startsWith("/")
        ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`
        : src
}

function fontString(
    f: FontValue,
    size: number,
    fallbackFamily: string,
    fallbackWeight: number
) {
    const family = f?.fontFamily || fallbackFamily
    const weight = f?.fontWeight || fallbackWeight
    const style = f?.fontStyle === "italic" ? "italic " : ""
    return `${style}${weight} ${size}px ${family}`
}

function roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
) {
    const rr = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + rr, y)
    ctx.arcTo(x + w, y, x + w, y + h, rr)
    ctx.arcTo(x + w, y + h, x, y + h, rr)
    ctx.arcTo(x, y + h, x, y, rr)
    ctx.arcTo(x, y, x + w, y, rr)
    ctx.closePath()
}

function drawCover(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number
) {
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
    const iw = img.naturalWidth * s
    const ih = img.naturalHeight * s
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih)
}

function setSpacing(ctx: CanvasRenderingContext2D, em: number, size: number) {
    const anyCtx = ctx as CanvasRenderingContext2D & { letterSpacing?: string }
    if ("letterSpacing" in anyCtx) anyCtx.letterSpacing = `${em * size}px`
}

function hash(str: string) {
    let h = 2166136261
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i)
        h = Math.imul(h, 16777619)
    }
    return h >>> 0
}

function drawBarcode(
    ctx: CanvasRenderingContext2D,
    seed: string,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string
) {
    let s = hash(seed) || 1
    const rnd = () => {
        s ^= s << 13
        s ^= s >>> 17
        s ^= s << 5
        return ((s >>> 0) % 1000) / 1000
    }
    ctx.fillStyle = color
    let cx = x
    while (cx < x + w) {
        const bw = 2 + Math.floor(rnd() * 3) * 2
        if (rnd() > 0.35) ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h)
        cx += bw + 2 + Math.floor(rnd() * 2) * 2
    }
}

let grainCanvas: HTMLCanvasElement | null = null
function getGrain() {
    if (grainCanvas) return grainCanvas
    const c = document.createElement("canvas")
    c.width = c.height = 160
    const ctx = c.getContext("2d")!
    const d = ctx.createImageData(160, 160)
    for (let i = 0; i < d.data.length; i += 4) {
        const v = Math.random() * 255
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v
        d.data[i + 3] = 255
    }
    ctx.putImageData(d, 0, 0)
    grainCanvas = c
    return c
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
    const out: string[] = []
    for (const para of text.split(/\n/)) {
        const words = para.split(/\s+/).filter(Boolean)
        let line = ""
        for (const w of words) {
            const t = line ? line + " " + w : w
            if (ctx.measureText(t).width > maxW && line) {
                out.push(line)
                line = w
            } else line = t
        }
        if (line) out.push(line)
    }
    return out
}

type Assets = {
    photo: HTMLImageElement | null
    bg: HTMLImageElement | null
    logo: HTMLImageElement | null
    // video areas are left transparent here and filled with live video in the card shader
    bgVideo?: boolean
    photoVideo?: boolean
}

// photo frame on the front artwork, in texture pixels
const PHOTO_RECT = [76, 176, TEX_W - 152, 640]
const PHOTO_RADIUS = 30

function paintBackground(
    ctx: CanvasRenderingContext2D,
    p: LanyardProps,
    a: Assets
) {
    const W = TEX_W
    const H = TEX_H
    if (a.bgVideo) {
        ctx.clearRect(0, 0, W, H)
        if (p.imageOverlay > 0) {
            ctx.fillStyle = `rgba(0,0,0,${p.imageOverlay})`
            ctx.fillRect(0, 0, W, H)
        }
        return
    }
    ctx.fillStyle = p.backgroundColor
    ctx.fillRect(0, 0, W, H)
    if (p.background === "Gradient") {
        const g = ctx.createLinearGradient(0, 0, W, H)
        g.addColorStop(0, p.backgroundColor)
        g.addColorStop(1, p.backgroundColor2)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
        const r = ctx.createRadialGradient(
            W * 0.2,
            H * 0.1,
            0,
            W * 0.2,
            H * 0.1,
            W * 1.1
        )
        r.addColorStop(0, "rgba(255,255,255,0.10)")
        r.addColorStop(1, "rgba(255,255,255,0)")
        ctx.fillStyle = r
        ctx.fillRect(0, 0, W, H)
    } else if (p.background === "Image" && a.bg) {
        drawCover(ctx, a.bg, 0, 0, W, H)
        if (p.imageOverlay > 0) {
            ctx.fillStyle = `rgba(0,0,0,${p.imageOverlay})`
            ctx.fillRect(0, 0, W, H)
        }
    }
    // subtle print grain
    ctx.save()
    ctx.globalAlpha = 0.045
    ctx.globalCompositeOperation = "overlay"
    ctx.fillStyle = ctx.createPattern(getGrain(), "repeat")!
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
}

// `inkOnly` skips the background, leaving just the printed elements (see drawRelief)
function drawFront(
    ctx: CanvasRenderingContext2D,
    p: LanyardProps,
    a: Assets,
    inkOnly = false
) {
    const W = TEX_W
    const H = TEX_H
    const pad = 76
    if (!inkOnly) paintBackground(ctx, p, a)
    const labelFamily = "ui-monospace, SFMono-Regular, Menlo, monospace"
    const nameFamily = "Inter, system-ui, -apple-system, sans-serif"

    // top row
    ctx.textBaseline = "alphabetic"
    if (a.logo) {
        const lh = 58
        const lw = (a.logo.naturalWidth / a.logo.naturalHeight) * lh
        ctx.drawImage(a.logo, pad, 66, Math.min(lw, 300), lh)
    } else if (p.company) {
        ctx.fillStyle = p.textColor
        ctx.font = fontString(p.nameFont, 44, nameFamily, 600)
        setSpacing(ctx, -0.02, 44)
        ctx.fillText(p.company, pad, 116)
    }
    if (p.topRight) {
        ctx.font = fontString(p.labelFont, 27, labelFamily, 500)
        setSpacing(ctx, 0.08, 27)
        ctx.fillStyle = p.textColor
        ctx.globalAlpha = 0.85
        ctx.textAlign = "right"
        ctx.fillText(p.topRight.toUpperCase(), W - pad, 110)
        ctx.textAlign = "left"
        ctx.globalAlpha = 1
    }

    // photo
    const hasPhoto = p.showPhoto && (!!a.photo || !!a.photoVideo)
    let y = 360
    if (hasPhoto) {
        const [px, py, pw, ph] = PHOTO_RECT
        ctx.save()
        roundRectPath(ctx, px, py, pw, ph, PHOTO_RADIUS)
        ctx.clip()
        if (a.photoVideo) ctx.clearRect(px, py, pw, ph)
        else if (a.photo) {
            if (p.photoStyle === "Mono")
                ctx.filter = "grayscale(1) contrast(1.08)"
            drawCover(ctx, a.photo, px, py, pw, ph)
            ctx.filter = "none"
        }
        const shade = ctx.createLinearGradient(0, py + ph * 0.55, 0, py + ph)
        shade.addColorStop(0, "rgba(0,0,0,0)")
        shade.addColorStop(1, "rgba(0,0,0,0.35)")
        ctx.fillStyle = shade
        ctx.fillRect(px, py, pw, ph)
        ctx.restore()
        y = py + ph + 64
    } else {
        y = 640
    }

    // tag pill
    if (p.tag) {
        const size = 26
        ctx.font = fontString(p.labelFont, size, labelFamily, 600)
        setSpacing(ctx, 0.1, size)
        const t = p.tag.toUpperCase()
        const tw = ctx.measureText(t).width
        const bh = 50
        roundRectPath(ctx, pad, y, tw + 44, bh, bh / 2)
        ctx.fillStyle = p.accentColor
        ctx.fill()
        ctx.fillStyle = p.tagTextColor || "#111111"
        ctx.fillText(t, pad + 22, y + 34)
        y += bh + 34
    }

    // name
    let size = 116
    const maxW = W - pad * 2
    let lines: string[] = []
    for (; size >= 64; size -= 4) {
        ctx.font = fontString(p.nameFont, size, nameFamily, 600)
        setSpacing(ctx, -0.035, size)
        lines = wrapLines(ctx, p.name || "", maxW)
        if (
            lines.length <= 2 &&
            lines.every((l) => ctx.measureText(l).width <= maxW)
        )
            break
    }
    ctx.fillStyle = p.textColor
    lines
        .slice(0, 2)
        .forEach((l, i) =>
            ctx.fillText(l, pad, y + size * 0.86 + i * size * 0.98)
        )
    y += size * 0.98 * Math.min(lines.length, 2) + 26

    // role
    if (p.role) {
        const rs = 30
        ctx.font = fontString(p.labelFont, rs, labelFamily, 500)
        setSpacing(ctx, 0.14, rs)
        ctx.globalAlpha = 0.72
        ctx.fillText(p.role.toUpperCase(), pad, y + rs)
        ctx.globalAlpha = 1
    }

    // footer
    const fy = H - 128
    ctx.save()
    ctx.strokeStyle = p.textColor
    ctx.globalAlpha = 0.28
    ctx.setLineDash([6, 8])
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(pad, fy - 34)
    ctx.lineTo(W - pad, fy - 34)
    ctx.stroke()
    ctx.restore()
    if (p.footer) {
        ctx.font = fontString(p.labelFont, 26, labelFamily, 500)
        setSpacing(ctx, 0.1, 26)
        ctx.fillStyle = p.textColor
        ctx.globalAlpha = 0.8
        ctx.fillText(p.footer.toUpperCase(), pad, fy + 30)
        ctx.globalAlpha = 1
    }
    ctx.globalAlpha = 0.85
    drawBarcode(
        ctx,
        p.name + p.company,
        W - pad - 230,
        fy - 2,
        230,
        44,
        p.textColor
    )
    ctx.globalAlpha = 1
    // keep the gaps between the bars flat too, so the barcode stays crisp
    if (inkOnly) ctx.fillRect(W - pad - 230, fy - 2, 230, 44)
}

function drawBack(ctx: CanvasRenderingContext2D, p: LanyardProps, a: Assets) {
    const W = TEX_W
    const H = TEX_H
    paintBackground(ctx, p, a)
    const labelFamily = "ui-monospace, SFMono-Regular, Menlo, monospace"
    const nameFamily = "Inter, system-ui, -apple-system, sans-serif"
    ctx.textAlign = "center"
    ctx.fillStyle = p.textColor
    if (a.logo) {
        const lh = 120
        const lw = Math.min(
            (a.logo.naturalWidth / a.logo.naturalHeight) * lh,
            600
        )
        ctx.drawImage(a.logo, (W - lw) / 2, 560, lw, lh)
    } else if (p.company) {
        ctx.font = fontString(p.nameFont, 96, nameFamily, 600)
        setSpacing(ctx, -0.035, 96)
        ctx.fillText(p.company, W / 2, 660)
    }
    if (p.backText) {
        ctx.font = fontString(p.labelFont, 26, labelFamily, 500)
        setSpacing(ctx, 0.06, 26)
        ctx.globalAlpha = 0.6
        wrapLines(ctx, p.backText.toUpperCase(), 640).forEach((l, i) =>
            ctx.fillText(l, W / 2, 760 + i * 40)
        )
        ctx.globalAlpha = 1
    }
    ctx.globalAlpha = 0.8
    drawBarcode(
        ctx,
        p.company + p.footer,
        W / 2 - 180,
        H - 250,
        360,
        60,
        p.textColor
    )
    ctx.globalAlpha = 1
    if (p.footer) {
        ctx.font = fontString(p.labelFont, 24, labelFamily, 500)
        setSpacing(ctx, 0.1, 24)
        ctx.globalAlpha = 0.7
        ctx.fillText(p.footer.toUpperCase(), W / 2, H - 140)
        ctx.globalAlpha = 1
    }
    ctx.textAlign = "left"
}

// Relief map for the card front: red = material height, alpha = bare material.
// Printed elements (plus a small margin) are punched out so the shader leaves
// the photo, lettering, badge and barcode untouched.
function drawRelief(
    height: HTMLImageElement,
    p: LanyardProps,
    a: Assets,
    scale: number
) {
    const make = () => {
        const c = document.createElement("canvas")
        c.width = Math.round(TEX_W * scale)
        c.height = Math.round(TEX_H * scale)
        const ctx = c.getContext("2d")!
        ctx.scale(scale, scale)
        return { c, ctx }
    }
    const ink = make()
    drawFront(ink.ctx, p, a, true)
    const relief = make()
    drawCover(relief.ctx, height, 0, 0, TEX_W, TEX_H)
    relief.ctx.globalCompositeOperation = "destination-out"
    for (const [dx, dy] of [[0, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]])
        relief.ctx.drawImage(ink.c, dx, dy, TEX_W, TEX_H)
    return relief.c
}

const STRAP_TEX_W = 512
type StrapTextures = {
    color: HTMLCanvasElement
    height: HTMLCanvasElement
    tile: number
}
async function drawStrap(
    p: LanyardProps,
    shouldStop?: () => boolean
): Promise<StrapTextures | null> {
    const W = STRAP_TEX_W
    const text = (p.strapText || "").toUpperCase()
    const gap = 440
    const measure = document.createElement("canvas").getContext("2d")!
    let fs = 196
    let font = fontString(
        p.labelFont,
        fs,
        "ui-monospace, SFMono-Regular, Menlo, monospace",
        600
    )
    measure.font = font
    setSpacing(measure, 0.04, fs)
    let tw = text ? measure.measureText(text).width : 0
    if (tw + gap > 4000) {
        fs = Math.max(80, Math.floor(fs * ((4000 - gap) / tw)))
        font = fontString(
            p.labelFont,
            fs,
            "ui-monospace, SFMono-Regular, Menlo, monospace",
            600
        )
        measure.font = font
        setSpacing(measure, 0.04, fs)
        tw = measure.measureText(text).width
    }
    // tile height is a multiple of the weave repeat so the texture loops seamlessly
    const weft = 14
    const tile =
        Math.ceil(Math.max(1024, Math.min(4096, tw + gap)) / (weft * 2)) *
        (weft * 2)

    // printed ink mask
    const mask = document.createElement("canvas")
    mask.width = W
    mask.height = tile
    // read back below: a CPU canvas avoids stalling on the GPU queue of live frames
    const mctx = mask.getContext("2d", { willReadFrequently: true })!
    if (text) {
        mctx.save()
        mctx.translate(W / 2, gap / 2)
        mctx.rotate(Math.PI / 2)
        mctx.font = font
        setSpacing(mctx, 0.04, fs)
        mctx.fillStyle = "#fff"
        mctx.textBaseline = "middle"
        mctx.fillText(text, 0, 6)
        mctx.restore()
    }
    const ink = mctx.getImageData(0, 0, W, tile).data

    const base = parseColor(p.strapColor)
    const inkC = parseColor(p.strapTextColor)
    const color = document.createElement("canvas")
    color.width = W
    color.height = tile
    const height = document.createElement("canvas")
    height.width = W
    height.height = tile
    const cctx = color.getContext("2d")!
    const hctx = height.getContext("2d")!
    const cd = cctx.createImageData(W, tile)
    const hd = hctx.createImageData(W, tile)
    const rib = 30 // warp rib spacing across the strap
    let seed = 1234567
    const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0
        return seed / 4294967296
    }
    const colNoise = new Float32Array(W)
    const xRibH = new Float32Array(W)
    const xParity = new Uint8Array(W)
    const xSelvage = new Uint8Array(W)
    const xEdgeLow = new Uint8Array(W)
    const xEdgeDark = new Float32Array(W)
    for (let x = 0; x < W; x++) {
        colNoise[x] = rnd() - 0.5
        const edge = Math.min(x, W - 1 - x)
        const selvage = edge < 30
        const period = selvage ? 12 : rib
        xRibH[x] = Math.pow(0.5 + 0.5 * Math.cos((2 * Math.PI * x) / period), 0.45)
        xParity[x] = Math.floor(x / period) % 2
        xSelvage[x] = selvage ? 1 : 0
        xEdgeLow[x] = edge < 4 ? 1 : 0
        xEdgeDark[x] = 0.7 + 0.3 * Math.min(1, edge / 10)
    }
    const twoPiOverWeft = (2 * Math.PI) / weft
    for (let y = 0; y < tile; y++) {
        if (y > 0 && y % 32 === 0) {
            await new Promise<void>((r) => setTimeout(r, 0))
            if (shouldStop?.()) return null
        }
        const wf0 = 0.5 + 0.5 * Math.cos(twoPiOverWeft * y)
        const wf1 = 0.5 + 0.5 * Math.cos(twoPiOverWeft * (y + weft / 2))
        for (let x = 0; x < W; x++) {
            const ribH = xRibH[x]
            const wf = xParity[x] ? wf1 : wf0
            const fibre = (rnd() - 0.5) * 0.18 + colNoise[x] * 0.25
            let h = 0.66 * ribH + 0.28 * wf * ribH + 0.04 + fibre * 0.45
            if (xSelvage[x]) h = h * 0.9 + 0.12
            if (xEdgeLow[x]) h *= 0.6
            h = Math.max(0, Math.min(1, h))
            const shade = 0.52 + 0.62 * h + fibre * 0.1
            const k = (y * W + x) * 4
            const ia = (ink[k + 3] / 255) * (0.82 + 0.3 * h)
            const edgeDark = xEdgeDark[x]
            for (let c = 0; c < 3; c++) {
                // yarn catches a little light on the ridges, so even black webbing shows its weave
                const fabric = base[c] * shade + 0.075 * h * h
                const printed = inkC[c] * (0.9 + 0.12 * h)
                const v = (fabric * (1 - ia) + printed * ia) * edgeDark
                cd.data[k + c] = Math.max(0, Math.min(255, Math.round(v * 255)))
            }
            cd.data[k + 3] = 255
            const hv = Math.round(h * 255)
            hd.data[k] = hd.data[k + 1] = hd.data[k + 2] = hv
            hd.data[k + 3] = 255
        }
    }
    cctx.putImageData(cd, 0, 0)
    hctx.putImageData(hd, 0, 0)
    return { color, height, tile }
}

// ─────────────────────────────────────────────────────────────────────────────
// Geometry
// ─────────────────────────────────────────────────────────────────────────────

function cardOutline(): number[][] {
    const pts: number[][] = []
    const hw = CARD_W / 2 - CARD_R
    const hh = CARD_H / 2 - CARD_R
    const corners = [
        [hw, hh, 0],
        [-hw, hh, Math.PI / 2],
        [-hw, -hh, Math.PI],
        [hw, -hh, (3 * Math.PI) / 2],
    ]
    const seg = 10
    for (const [cx, cy, a0] of corners) {
        for (let i = 0; i <= seg; i++) {
            const a = a0 + (i / seg) * (Math.PI / 2)
            pts.push([
                cx + Math.cos(a) * CARD_R,
                cy + Math.sin(a) * CARD_R,
                Math.cos(a),
                Math.sin(a),
            ])
        }
    }
    return pts
}

function buildCardMeshes() {
    const o = cardOutline()
    const face: number[] = []
    for (let i = 0; i < o.length; i++) {
        const a = o[i]
        const b = o[(i + 1) % o.length]
        face.push(0, 0, 0, 0, 0, a[0], a[1], 0, 0, 0, b[0], b[1], 0, 0, 0)
    }
    const side: number[] = []
    for (let i = 0; i <= o.length; i++) {
        const a = o[i % o.length]
        side.push(a[0], a[1], 1, a[2], a[3], a[0], a[1], -1, a[2], a[3])
    }
    return {
        face: new Float32Array(face),
        side: new Float32Array(side),
        sideCount: (o.length + 1) * 2,
    }
}

function tubeMesh(
    path: V3[],
    radius: number,
    radial: number,
    out: number[],
    capEnd = true
) {
    const n = path.length
    const T: V3[] = []
    for (let i = 0; i < n; i++) {
        const a = path[Math.max(0, i - 1)]
        const b = path[Math.min(n - 1, i + 1)]
        T.push(norm(sub(b, a)))
    }
    let N: V3 =
        Math.abs(T[0][0]) < 0.9
            ? norm(cross(T[0], [1, 0, 0]))
            : norm(cross(T[0], [0, 1, 0]))
    const rings: { p: V3; n: V3 }[][] = []
    for (let i = 0; i < n; i++) {
        N = norm(sub(N, mul(T[i], dot(N, T[i]))))
        const B = cross(T[i], N)
        const ring: { p: V3; n: V3 }[] = []
        for (let k = 0; k <= radial; k++) {
            const a = (k / radial) * Math.PI * 2
            const nn = add(mul(N, Math.cos(a)), mul(B, Math.sin(a)))
            ring.push({ p: add(path[i], mul(nn, radius)), n: nn })
        }
        rings.push(ring)
    }
    const push = (v: { p: V3; n: V3 }) =>
        out.push(v.p[0], v.p[1], v.p[2], v.n[0], v.n[1], v.n[2])
    for (let i = 0; i < n - 1; i++) {
        for (let k = 0; k < radial; k++) {
            const a = rings[i][k]
            const b = rings[i][k + 1]
            const c = rings[i + 1][k]
            const d = rings[i + 1][k + 1]
            push(a)
            push(c)
            push(b)
            push(b)
            push(c)
            push(d)
        }
    }
    if (capEnd) {
        for (const [idx, dir] of [
            [0, -1],
            [n - 1, 1],
        ] as [number, number][]) {
            const center = path[idx]
            const cn = mul(T[idx], dir)
            for (let k = 0; k < radial; k++) {
                const a = rings[idx][k]
                const b = rings[idx][k + 1]
                out.push(center[0], center[1], center[2], cn[0], cn[1], cn[2])
                out.push(a.p[0], a.p[1], a.p[2], cn[0], cn[1], cn[2])
                out.push(b.p[0], b.p[1], b.p[2], cn[0], cn[1], cn[2])
            }
        }
    }
}

function boxMesh(min: V3, max: V3, out: number[]) {
    const [x0, y0, z0] = min
    const [x1, y1, z1] = max
    const faces: [V3, V3[]][] = [
        [
            [1, 0, 0],
            [
                [x1, y0, z0],
                [x1, y1, z0],
                [x1, y1, z1],
                [x1, y0, z1],
            ],
        ],
        [
            [-1, 0, 0],
            [
                [x0, y0, z1],
                [x0, y1, z1],
                [x0, y1, z0],
                [x0, y0, z0],
            ],
        ],
        [
            [0, 1, 0],
            [
                [x0, y1, z0],
                [x0, y1, z1],
                [x1, y1, z1],
                [x1, y1, z0],
            ],
        ],
        [
            [0, -1, 0],
            [
                [x0, y0, z1],
                [x0, y0, z0],
                [x1, y0, z0],
                [x1, y0, z1],
            ],
        ],
        [
            [0, 0, 1],
            [
                [x0, y0, z1],
                [x1, y0, z1],
                [x1, y1, z1],
                [x0, y1, z1],
            ],
        ],
        [
            [0, 0, -1],
            [
                [x1, y0, z0],
                [x0, y0, z0],
                [x0, y1, z0],
                [x1, y1, z0],
            ],
        ],
    ]
    for (const [n, q] of faces) {
        for (const i of [0, 1, 2, 0, 2, 3])
            out.push(q[i][0], q[i][1], q[i][2], n[0], n[1], n[2])
    }
}

function circlePath(center: V3, r: number, plane: "xy" | "yz", seg = 48): V3[] {
    const pts: V3[] = []
    for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2
        pts.push(
            plane === "xy"
                ? [
                      center[0] + Math.cos(a) * r,
                      center[1] + Math.sin(a) * r,
                      center[2],
                  ]
                : [
                      center[0],
                      center[1] + Math.cos(a) * r,
                      center[2] + Math.sin(a) * r,
                  ]
        )
    }
    return pts
}

// Split ring in its own frame: origin at the ring centre, ring in the y–z plane.
// +y points down toward the card hole, so the top of the ring is at y = -RING_R.
function buildRingMesh(): Float32Array {
    const out: number[] = []
    tubeMesh(
        circlePath([-RING_WIRE * 0.95, 0, 0], RING_R, "yz", 56),
        RING_WIRE,
        12,
        out,
        false
    )
    tubeMesh(
        circlePath([RING_WIRE * 0.95, 0, 0], RING_R, "yz", 56),
        RING_WIRE,
        12,
        out,
        false
    )
    return new Float32Array(out)
}

// Metal crimp that finishes the strap end, with a small eye the split ring passes through.
// Origin at the strap end, +y points down toward the ring.
function buildCrimpMesh(): Float32Array {
    const out: number[] = []
    const hw = STRAP_W * 0.55
    const h = 0.046
    const t = 0.0065
    boxMesh([-hw, 0.004, -t], [hw, h - 0.004, t], out)
    tubeMesh(
        [
            [-hw, 0.004, 0],
            [hw, 0.004, 0],
        ],
        t,
        12,
        out
    )
    tubeMesh(
        [
            [-hw, h - 0.004, 0],
            [hw, h - 0.004, 0],
        ],
        t,
        12,
        out
    )
    // crimped ridges
    for (const y of [0.016, 0.03])
        tubeMesh(
            [
                [-hw * 0.96, y, -t],
                [hw * 0.96, y, -t],
            ],
            0.0022,
            8,
            out
        )
    // eye
    tubeMesh(
        circlePath([0, CRIMP_EYE, 0], 0.013, "xy", 32),
        0.0048,
        10,
        out,
        false
    )
    tubeMesh(
        [
            [0, h - 0.004, 0],
            [0, CRIMP_EYE - 0.012, 0],
        ],
        0.005,
        10,
        out
    )
    return new Float32Array(out)
}

// Metal eyelet (grommet) around the round punched hole, in card space.
function buildGrommetMesh(): Float32Array {
    const out: number[] = []
    const r = HOLE_R + 0.0045
    for (const z of [CARD_T / 2 + 0.0015, -CARD_T / 2 - 0.0015]) {
        tubeMesh(
            circlePath([0, HOLE_Y, z], r, "xy", 48),
            0.0055,
            10,
            out,
            false
        )
    }
    // barrel lining the hole
    const barrel: number[] = []
    const seg = 40
    for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2
        const a1 = ((i + 1) / seg) * Math.PI * 2
        const p = (a: number, z: number): number[] => [
            Math.cos(a) * HOLE_R,
            HOLE_Y + Math.sin(a) * HOLE_R,
            z,
            -Math.cos(a),
            -Math.sin(a),
            0,
        ]
        const zt = CARD_T / 2 + 0.0015
        const q = [
            p(a0, zt),
            p(a1, zt),
            p(a1, -zt),
            p(a0, zt),
            p(a1, -zt),
            p(a0, -zt),
        ]
        for (const v of q) barrel.push(...v)
    }
    return new Float32Array([...out, ...barrel])
}

function catmull(points: V3[], sub: number): V3[] {
    const out: V3[] = []
    const n = points.length
    for (let i = 0; i < n - 1; i++) {
        const p0 = points[Math.max(0, i - 1)]
        const p1 = points[i]
        const p2 = points[i + 1]
        const p3 = points[Math.min(n - 1, i + 2)]
        for (let s = 0; s < sub; s++) {
            const t = s / sub
            const t2 = t * t
            const t3 = t2 * t
            const f = (k: number) =>
                0.5 *
                (2 * p1[k] +
                    (-p0[k] + p2[k]) * t +
                    (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
                    (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)
            out.push([f(0), f(1), f(2)])
        }
    }
    out.push(points[n - 1])
    return out
}

// ─────────────────────────────────────────────────────────────────────────────
// Shaders
// ─────────────────────────────────────────────────────────────────────────────

const LIGHTING = /* glsl */ `
uniform vec3 uKeyDir;
uniform vec3 uKeyPos;
uniform vec3 uKeyCol;
uniform float uAmbient;
uniform float uExposure;
uniform vec3 uBoxC[2];
uniform vec3 uBoxU[2];
uniform vec3 uBoxV[2];
uniform vec3 uBoxN[2];
uniform vec2 uBoxS[2];
uniform float uBoxI[2];
float softbox(int i, vec3 P, vec3 R, float rough) {
    float dn = dot(R, uBoxN[i]);
    if (dn > -0.0001) return 0.0;
    float t = dot(uBoxC[i] - P, uBoxN[i]) / dn;
    if (t < 0.0) return 0.0;
    vec3 Q = P + R * t;
    vec2 q = abs(vec2(dot(Q - uBoxC[i], uBoxU[i]), dot(Q - uBoxC[i], uBoxV[i]))) - uBoxS[i];
    float soft = (0.04 + rough * 0.9) * (0.4 + t * 0.12);
    return (1.0 - smoothstep(-soft, soft, q.x)) * (1.0 - smoothstep(-soft, soft, q.y));
}
vec3 envMap(vec3 P, vec3 r, float rough) {
    float s = mix(1.0, 4.0, rough);
    vec3 base = mix(vec3(0.010, 0.010, 0.012), vec3(0.075, 0.075, 0.085), smoothstep(-0.4, 1.0, r.y));
    vec3 rimDir = normalize(vec3(-uKeyDir.x * 1.3, 0.1, 0.45));
    float rim = smoothstep(1.0 - 0.05 * s, 1.0 - 0.008 * s, dot(r, rimDir));
    vec3 c = base + vec3(0.82, 0.88, 1.0) * rim * 0.9;
    c += uKeyCol * softbox(0, P, r, rough) * uBoxI[0];
    c += vec3(0.95, 0.97, 1.0) * softbox(1, P, r, rough) * uBoxI[1];
    return c;
}
vec3 keyLight(vec3 P) { return normalize(uKeyPos - P); }
float keyAtten(vec3 P) { float d = length(uKeyPos - P); float d0 = length(uKeyPos); return clamp((d0 * d0 * 0.25 + 1.0) / (d * d * 0.25 + 1.0), 0.0, 2.0); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 finish(vec3 c) { return pow(aces(c * uExposure), vec3(1.0 / 2.2)); }
`

const CARD_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec3 aPos;
in vec2 aNrm;
uniform mat4 uVP;
uniform mat4 uModel;
uniform float uZ;
uniform int uMode;
uniform float uThick;
uniform vec2 uSize;
out vec2 vUV;
out vec3 vW;
out vec3 vN;
out vec2 vP;
out vec3 vTu;
void main() {
    vec3 l;
    vec3 n;
    if (uMode == 2) { l = vec3(aPos.xy, aPos.z * uThick * 0.5); n = vec3(aNrm, 0.0); }
    else { l = vec3(aPos.xy, uZ); n = vec3(0.0, 0.0, uMode == 0 ? 1.0 : -1.0); }
    vec4 w = uModel * vec4(l, 1.0);
    vW = w.xyz;
    vN = mat3(uModel) * n;
    // world direction of increasing texture u on the front face (across the grain)
    vTu = mat3(uModel) * vec3(1.0, 0.0, 0.0);
    vP = aPos.xy;
    vUV = aPos.xy / uSize + 0.5;
    gl_Position = uVP * w;
}`

const CARD_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 vUV;
in vec3 vW;
in vec3 vN;
in vec2 vP;
in vec3 vTu;
uniform sampler2D uRelief;
uniform int uReliefOn;
uniform sampler2D uFront;
uniform sampler2D uBack;
uniform int uMode;
uniform vec3 uEdge;
uniform vec3 uCam;
uniform vec2 uHoleC;
uniform vec2 uHoleS;
uniform float uGloss;
uniform sampler2D uBgVid;
uniform sampler2D uPhotoVid;
uniform int uBgVidOn;
uniform int uPhotoVidOn;
uniform int uPhotoMono;
uniform vec4 uBgMap;
uniform vec4 uPhotoMap;
uniform vec4 uPhotoRect;
uniform float uPhotoR;
uniform vec2 uTexSize;
uniform int uTone;
uniform float uNatGain;
out vec4 o;
${LIGHTING}
const float BUMP = 0.3;
const float GLINT = 0.07;
const float SHEEN = 0.01;
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// printed artwork keeps its own contrast and colour: identity through the shadows and
// mid-tones, with a soft shoulder only for highlights (Khronos PBR Neutral)
vec3 neutralTone(vec3 c) {
    float x = min(c.r, min(c.g, c.b));
    float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
    c -= off;
    float peak = max(c.r, max(c.g, c.b));
    const float start = 0.76;
    if (peak < start) return c;
    const float d = 1.0 - start;
    float np = 1.0 - d * d / (peak + d - start);
    c *= np / peak;
    float g = 1.0 - 1.0 / (0.15 * (peak - np) + 1.0);
    return mix(c, vec3(np), g);
}
// live video layers that show through the transparent parts of the printed artwork
vec3 underlay(vec2 tc, bool front) {
    vec2 px = tc * uTexSize;
    if (front && uPhotoVidOn == 1) {
        vec2 hs = uPhotoRect.zw * 0.5;
        if (sdBox(px - uPhotoRect.xy - hs, hs, uPhotoR) < 2.0) {
            vec2 l = clamp((px - uPhotoRect.xy) / uPhotoRect.zw, 0.0, 1.0);
            vec3 v = texture(uPhotoVid, l * uPhotoMap.xy + uPhotoMap.zw).rgb;
            if (uPhotoMono == 1) {
                float g = dot(v, vec3(0.2126, 0.7152, 0.0722));
                v = vec3(clamp((g - 0.5) * 1.08 + 0.5, 0.0, 1.0));
            }
            return v;
        }
    }
    if (uBgVidOn == 1) return texture(uBgVid, tc * uBgMap.xy + uBgMap.zw).rgb;
    return vec3(0.0);
}
void main() {
    if (uMode != 2) {
        if (length(vP - uHoleC) < uHoleS.x) discard;
    }
    vec3 albedo;
    if (uMode == 0) {
        vec2 tc = vec2(vUV.x, 1.0 - vUV.y);
        vec4 t = texture(uFront, tc, -0.4);
        albedo = t.rgb + underlay(tc, true) * (1.0 - t.a);
    } else if (uMode == 1) {
        vec2 tc = vec2(1.0 - vUV.x, 1.0 - vUV.y);
        vec4 t = texture(uBack, tc, -0.4);
        albedo = t.rgb + underlay(tc, false) * (1.0 - t.a);
    } else albedo = uEdge;
    albedo = pow(albedo, vec3(2.2));
    vec3 N = normalize(vN);
    vec3 V = normalize(uCam - vW);
    float ndv = dot(N, V);
    if (ndv < 0.0) { N = -N; ndv = -ndv; }
    vec3 L = keyLight(vW);
    float att = keyAtten(vW);
    float wrap = max((dot(N, L) + 0.35) / 1.35, 0.0);
    vec3 diffuse = albedo * (uAmbient * (0.55 + 0.45 * N.y) + wrap * uKeyCol * 0.95 * att);
    vec3 H = normalize(L + V);
    float shin = mix(18.0, 260.0, uGloss);
    float spec = pow(max(dot(N, H), 0.0), shin) * (shin + 8.0) / 60.0 * uGloss * att;
    float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
    // brushed-metal relief: a faint glint along the grain, only on unprinted material.
    // The map encodes luminance, not real depth, so the slope stays small.
    vec3 Nr = N;
    float glint = 0.0;
    if (uReliefOn == 1 && uMode == 0) {
        vec2 ruv = vec2(vUV.x, 1.0 - vUV.y);
        // the grain is vertical, so only the slope across it matters; sample about
        // one screen pixel apart so minified fibres do not shimmer
        float e = max(1.0 / float(textureSize(uRelief, 0).x), fwidth(ruv.x) * 0.75);
        vec2 c0 = texture(uRelief, ruv).ra;
        vec2 xa = texture(uRelief, ruv - vec2(e, 0.0)).ra;
        vec2 xb = texture(uRelief, ruv + vec2(e, 0.0)).ra;
        float bare = smoothstep(0.92, 1.0, min(c0.y, min(xa.y, xb.y)));
        if (bare > 0.0) {
            float hx = xb.x / max(xb.y, 0.001) - xa.x / max(xa.y, 0.001);
            Nr = normalize(N - normalize(vTu) * hx * BUMP * bare);
            float lobe = pow(max(dot(Nr, H), 0.0), 36.0);
            float flatLobe = pow(max(dot(N, H), 0.0), 36.0);
            float h = c0.x / max(c0.y, 0.001);
            glint = att * bare * ((lobe - flatLobe) * GLINT + lobe * max(h - 0.5, 0.0) * SHEEN);
        }
    }
    vec3 R = reflect(-V, Nr);
    vec3 refl = envMap(vW, R, mix(0.6, 0.05, uGloss)) * (F * 0.85 + 0.035 * uGloss);
    float edgeDark = uMode == 2 ? 0.85 : 1.0;
    vec3 c = max(diffuse * edgeDark + refl + uKeyCol * (spec + glint), vec3(0.0));
    o = vec4(uTone == 1 ? finish(c) : pow(clamp(neutralTone(c * uNatGain), 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`

const METAL_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec3 aPos;
in vec3 aNrm;
uniform mat4 uVP;
uniform mat4 uModel;
out vec3 vW;
out vec3 vN;
void main() {
    vec4 w = uModel * vec4(aPos, 1.0);
    vW = w.xyz;
    vN = mat3(uModel) * aNrm;
    gl_Position = uVP * w;
}`

const METAL_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec3 vW;
in vec3 vN;
uniform vec3 uCam;
uniform vec3 uBase;
uniform float uRough;
out vec4 o;
${LIGHTING}
void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(uCam - vW);
    if (dot(N, V) < 0.0) N = -N;
    float ndv = max(dot(N, V), 0.0);
    vec3 F = uBase + (1.0 - uBase) * pow(1.0 - ndv, 5.0);
    vec3 R = reflect(-V, N);
    vec3 e = envMap(vW, R, uRough);
    vec3 H = normalize(keyLight(vW) + V);
    float sp = pow(max(dot(N, H), 0.0), mix(260.0, 40.0, uRough)) * 2.2;
    vec3 c = e * F * 1.15 + uKeyCol * sp * F + uBase * uAmbient * 0.12;
    o = vec4(finish(c), 1.0);
}`

const STRAP_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec3 aPos;
in vec3 aNrm;
in vec2 aUV;
in vec3 aWid;
uniform mat4 uVP;
out vec3 vW;
out vec3 vN;
out vec2 vUV;
out vec3 vWid;
void main() {
    vW = aPos;
    vN = aNrm;
    vUV = aUV;
    vWid = aWid;
    gl_Position = uVP * vec4(aPos, 1.0);
}`

const STRAP_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec3 vW;
in vec3 vN;
in vec2 vUV;
in vec3 vWid;
uniform sampler2D uTex;
uniform sampler2D uHeight;
uniform vec2 uTexel;
uniform vec3 uCam;
out vec4 o;
${LIGHTING}
void main() {
    vec3 albedo = pow(texture(uTex, vUV, -0.3).rgb, vec3(2.2));
    vec3 N = normalize(vN);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(uCam - vW);
    if (dot(N, V) < 0.0) N = -N;
    // woven relief from the height map (fades out with distance through mipmapping)
    vec3 Wd = normalize(vWid - N * dot(vWid, N));
    vec3 Td = cross(N, Wd);
    // sample one screen pixel apart so the relief still reads at normal viewing size
    vec2 e = max(uTexel, fwidth(vUV) * 0.6);
    float hx = texture(uHeight, vUV + vec2(e.x, 0.0)).r - texture(uHeight, vUV - vec2(e.x, 0.0)).r;
    float hy = texture(uHeight, vUV + vec2(0.0, e.y)).r - texture(uHeight, vUV - vec2(0.0, e.y)).r;
    vec3 Nb = normalize(N - (Wd * hx + Td * hy) * 2.6);
    float h = texture(uHeight, vUV).r;
    vec3 L = keyLight(vW);
    float att = keyAtten(vW);
    float wrap = max((dot(Nb, L) + 0.45) / 1.45, 0.0);
    float ao = 0.5 + 0.5 * h;
    vec3 diffuse = albedo * (uAmbient * (0.55 + 0.45 * Nb.y) + wrap * uKeyCol * att) * ao;
    // fibres run along the strap: anisotropic (Kajiya-Kay) sheen, tinted by the dyed yarn
    vec3 H = normalize(L + V);
    float th = dot(Td, H);
    float aniso = pow(sqrt(max(1.0 - th * th, 0.0)), 90.0) * 0.075 * att;
    float ndv = max(dot(Nb, V), 0.0);
    float rim = pow(1.0 - ndv, 3.0) * 0.035;
    vec3 tint = mix(vec3(1.0), albedo / max(max(albedo.r, max(albedo.g, albedo.b)), 0.03), 0.7);
    float roundEdge = 0.8 + 0.2 * sin(vUV.x * 3.14159);
    vec3 c = (diffuse + tint * (uKeyCol * aniso + vec3(rim)) * h * h * 2.2) * roundEdge;
    o = vec4(finish(c), 1.0);
}`

const SHADOW_VS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 aPos;
uniform mat4 uVP;
uniform mat4 uModel;
uniform vec2 uExt;
out vec2 vP;
void main() {
    vP = aPos * uExt;
    gl_Position = uVP * uModel * vec4(vP, 0.0, 1.0);
}`

const SHADOW_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 vP;
uniform vec2 uHalf;
uniform float uBlur;
uniform float uOpacity;
out vec4 o;
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
    float d = sdBox(vP, uHalf, 0.05);
    float a = (1.0 - smoothstep(-uBlur, uBlur, d)) * uOpacity;
    o = vec4(0.0, 0.0, 0.0, a);
}`

function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
    const make = (type: number, src: string) => {
        const s = gl.createShader(type)!
        gl.shaderSource(s, src)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
            throw new Error(gl.getShaderInfoLog(s) || "shader")
        return s
    }
    const p = gl.createProgram()!
    gl.attachShader(p, make(gl.VERTEX_SHADER, vs))
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(p) || "link")
    const u: Record<string, WebGLUniformLocation | null> = {}
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i)!
        u[info.name] = gl.getUniformLocation(p, info.name)
    }
    return { p, u }
}

// ─────────────────────────────────────────────────────────────────────────────
// Physics (position based dynamics)
// ─────────────────────────────────────────────────────────────────────────────

type Params = Pick<
    LanyardProps,
    | "cardSize"
    | "cardPosition"
    | "anchorX"
    | "gravity"
    | "damping"
    | "pullRange"
    | "idleMotion"
    | "dropIn"
    | "lightAngle"
    | "lightIntensity"
    | "gloss"
    | "cardTone"
    | "shadow"
    | "shadowOpacity"
    | "clipFinish"
    | "edgeColor"
>

const CARD_LOCAL: V3[] = [
    [-CARD_W / 2, CARD_H / 2, 0],
    [CARD_W / 2, CARD_H / 2, 0],
    [CARD_W / 2, -CARD_H / 2, 0],
    [-CARD_W / 2, -CARD_H / 2, 0],
    [0, HOLE_Y, 0],
    [0, 0, 0.28],
]
const CARD_MASS = [0.22, 0.22, 0.22, 0.22, 0.05, 0.05]
const ROPE_MASS = 0.025

class Sim {
    n = ROPE_NODES + 1 + CARD_LOCAL.length
    pos = new Float32Array(this.n * 3)
    prev = new Float32Array(this.n * 3)
    inv = new Float32Array(this.n)
    cons: [number, number, number][] = [] // rigid: clip + card
    ropeLambda = new Float32Array(ROPE_NODES)
    card0 = ROPE_NODES + 1
    hole = ROPE_NODES + 1 + 4
    anchor: V3 = [0, 0, 0]
    seg = 0.1
    // drag state: target is where the pointer wants the grabbed point to be
    dragging = false
    dragKind: "card" | "strap" = "card"
    dragUV = [0.5, 0.5]
    dragNode = 1
    dragNodeT = 0
    dragTarget: V3 = [0, 0, 0]
    smoothTarget: V3 = [0, 0, 0]
    dragLambda = 0
    time = 0
    yaw = 0
    yawRaw = 0
    // the strap hangs over a nail above the view; `feed` is extra strap pulled over it
    base = 1
    feed = 0
    feedVel = 0
    maxFeed = 1.6
    // visible area at z = 0 (half width / half height) and camera distance, for drag limits
    viewHW = 2
    viewHH = 2
    camD = 4
    grabFromEnd = 0 // strap grabs: distance of the grabbed spot from the strap's lower end

    get(i: number): V3 {
        return [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]]
    }
    set(i: number, v: V3, also = true) {
        this.pos[i * 3] = v[0]
        this.pos[i * 3 + 1] = v[1]
        this.pos[i * 3 + 2] = v[2]
        if (also) {
            this.prev[i * 3] = v[0]
            this.prev[i * 3 + 1] = v[1]
            this.prev[i * 3 + 2] = v[2]
        }
    }

    restSeg(ropeLen: number) {
        // compensate the tiny static sag of the (nearly inextensible) webbing
        const sagPerSeg = 24 * this.ropeCompliance()
        return Math.max(0.01, ropeLen / ROPE_NODES - sagPerSeg)
    }

    length() {
        return this.base + this.feed
    }

    init(anchor: V3, ropeLen: number, restCenter: V3, drop: boolean) {
        this.anchor = anchor
        this.base = ropeLen
        this.feed = 0
        this.feedVel = 0
        this.seg = this.restSeg(ropeLen)
        this.inv[0] = 0
        for (let i = 1; i <= ROPE_NODES; i++) this.inv[i] = 1 / ROPE_MASS
        CARD_MASS.forEach((m, k) => (this.inv[this.card0 + k] = 1 / m))
        const ang = drop ? 0.7 : 0
        const lift = drop ? 1.25 : 0
        const side = drop ? 0.25 : 0
        const center: V3 = [
            restCenter[0] + side,
            restCenter[1] + lift,
            restCenter[2],
        ]
        CARD_LOCAL.forEach((l, k) => {
            const r: V3 = [
                l[0] * Math.cos(ang) + l[2] * Math.sin(ang),
                l[1],
                -l[0] * Math.sin(ang) + l[2] * Math.cos(ang),
            ]
            this.set(this.card0 + k, add(center, r))
        })
        const hole = this.get(this.hole)
        const ropeEnd = add(hole, [0, CLIP_LEN, 0])
        this.set(0, anchor)
        for (let i = 1; i <= ROPE_NODES; i++) {
            const t = i / ROPE_NODES
            const p = add(mul(anchor, 1 - t), mul(ropeEnd, t))
            p[0] += Math.sin(t * Math.PI) * (drop ? 0.35 : 0)
            this.set(i, p)
        }
        this.buildConstraints()
        const fr = this.cardFrame()
        this.yawRaw = Math.atan2(fr.z[0], fr.z[2])
        this.yaw = this.yawRaw
    }

    buildConstraints() {
        this.cons = []
        this.cons.push([ROPE_NODES, this.hole, CLIP_LEN])
        for (let a = 0; a < CARD_LOCAL.length; a++) {
            for (let b = a + 1; b < CARD_LOCAL.length; b++) {
                this.cons.push([
                    this.card0 + a,
                    this.card0 + b,
                    len(sub(CARD_LOCAL[a], CARD_LOCAL[b])),
                ])
            }
        }
    }

    setRope(anchor: V3, ropeLen: number) {
        this.anchor = anchor
        this.set(0, anchor)
        this.base = ropeLen
        this.seg = this.restSeg(this.length())
    }

    // woven webbing barely stretches
    ropeCompliance() {
        return 0.000006
    }

    // distance between the grabbed spot on the card and the card hole
    grabToHole() {
        const x = (this.dragUV[0] - 0.5) * CARD_W
        const y = (this.dragUV[1] - 0.5) * CARD_H
        return Math.hypot(x, y - HOLE_Y)
    }

    grabStrap(node: number, t: number) {
        this.dragKind = "strap"
        this.grabFromEnd = this.length() * (1 - (node + t) / ROPE_NODES)
        this.syncStrapGrab()
    }

    // the grabbed spot stays on the same piece of webbing while strap slides over the nail
    syncStrapGrab() {
        const pos = Math.max(
            0.5,
            Math.min(
                ROPE_NODES - 0.02,
                ROPE_NODES * (1 - this.grabFromEnd / this.length())
            )
        )
        this.dragNode = Math.min(ROPE_NODES - 1, Math.floor(pos))
        this.dragNodeT = pos - this.dragNode
    }

    // how much strap the pointer currently asks for
    needed() {
        const d = len(sub(this.smoothTarget, this.anchor))
        if (this.dragKind === "strap") return d + this.grabFromEnd
        return d - CLIP_LEN - this.grabToHole()
    }

    step(
        dt: number,
        g: number,
        dampPerSec: number,
        idle: number,
        torsion = 2.6
    ) {
        this.time += dt
        const damp = Math.exp(-dampPerSec * dt)
        const dt2 = dt * dt
        const t = this.time
        const fr = this.cardFrame()

        // strap torsion: the lanyard slowly untwists so the front faces forward again
        const raw = Math.atan2(fr.z[0], fr.z[2])
        let d = raw - this.yawRaw
        if (d > Math.PI) d -= Math.PI * 2
        if (d < -Math.PI) d += Math.PI * 2
        this.yawRaw = raw
        this.yaw += d
        const spin =
            -torsion *
            (this.dragging ? 0.35 : 1) *
            Math.max(-6, Math.min(6, this.yaw))

        // smooth the pointer target so fast mouse moves never teleport the card,
        // and keep it within what the strap can actually reach (no fighting = no slingshot)
        if (this.dragging) {
            const k = 1 - Math.exp(-dt * 60)
            this.smoothTarget = add(
                this.smoothTarget,
                mul(sub(this.dragTarget, this.smoothTarget), k)
            )
            const reach = this.reach()
            const off = sub(this.smoothTarget, this.anchor)
            const dist = len(off)
            if (dist > reach)
                this.smoothTarget = add(this.anchor, mul(off, reach / dist))
            this.clampTargetToView()
        }

        // pulling slides more strap over the nail (it never stretches); letting go reels it
        // back like a counterweight on the other side, with a little bounce
        const goal = this.dragging
            ? Math.max(0, Math.min(this.maxFeed, this.needed() - this.base))
            : 0
        const fw = this.dragging ? 24 : 7.5
        const fz = this.dragging ? 1 : 0.5
        this.feedVel +=
            (fw * fw * (goal - this.feed) - 2 * fz * fw * this.feedVel) * dt
        this.feed += this.feedVel * dt
        if (this.feed < -0.05) {
            this.feed = -0.05
            this.feedVel = Math.max(0, this.feedVel)
        } else if (this.feed > this.maxFeed) {
            this.feed = this.maxFeed
            this.feedVel = Math.min(0, this.feedVel)
        }
        this.seg = this.restSeg(this.length())
        if (this.dragging && this.dragKind === "strap") this.syncStrapGrab()

        // card centre-of-mass velocity, used for angular damping
        let cvx = 0,
            cvy = 0,
            cvz = 0,
            cm = 0
        for (let k = 0; k < CARD_LOCAL.length; k++) {
            const i = (this.card0 + k) * 3
            const m = 1 / this.inv[this.card0 + k]
            cvx += (this.pos[i] - this.prev[i]) * m
            cvy += (this.pos[i + 1] - this.prev[i + 1]) * m
            cvz += (this.pos[i + 2] - this.prev[i + 2]) * m
            cm += m
        }
        cvx /= cm
        cvy /= cm
        cvz /= cm
        const angDamp = Math.exp(-(this.dragging ? 2.6 : 0.9) * dt)

        for (let i = 1; i < this.n; i++) {
            if (this.inv[i] === 0) continue
            const k = i * 3
            let vx = (this.pos[k] - this.prev[k]) * damp
            let vy = (this.pos[k + 1] - this.prev[k + 1]) * damp
            let vz = (this.pos[k + 2] - this.prev[k + 2]) * damp
            const vl = Math.hypot(vx, vy, vz)
            const vmax = 0.1
            if (vl > vmax) {
                vx *= vmax / vl
                vy *= vmax / vl
                vz *= vmax / vl
            }
            const isCard = i >= this.card0
            if (isCard) {
                // damp rotation (relative motion) more than translation
                vx = cvx * damp + (vx - cvx * damp) * angDamp
                vy = cvy * damp + (vy - cvy * damp) * angDamp
                vz = cvz * damp + (vz - cvz * damp) * angDamp
            }
            this.prev[k] = this.pos[k]
            this.prev[k + 1] = this.pos[k + 1]
            this.prev[k + 2] = this.pos[k + 2]
            let ax = 0
            let az = 0
            if (idle > 0 && !this.dragging && isCard) {
                const local = i - this.card0
                const sideSign =
                    local === 1 || local === 2
                        ? 1
                        : local === 0 || local === 3
                          ? -1
                          : 0
                ax =
                    idle * 0.18 * Math.sin(t * 0.55) +
                    idle * 0.07 * Math.sin(t * 1.31)
                az = idle * 0.22 * sideSign * Math.sin(t * 0.42 + 1.2)
            }
            if (spin !== 0 && isCard) {
                const rx = this.pos[k] - fr.center[0]
                const rz = this.pos[k + 2] - fr.center[2]
                ax += spin * rz
                az += -spin * rx
            }
            this.pos[k] += vx + ax * dt2
            this.pos[k + 1] += vy - g * dt2
            this.pos[k + 2] += vz + az * dt2
        }

        // constraints (XPBD for the elastic strap and the drag, hard for card + clip)
        this.ropeLambda.fill(0)
        this.dragLambda = 0
        const ropeAlpha = this.ropeCompliance() / dt2
        const dragAlpha = 0.000018 / dt2
        for (let it = 0; it < ITER; it++) {
            if (this.dragging) this.solveDrag(dragAlpha)
            for (let s = 0; s < ROPE_NODES; s++) this.solveRope(s, ropeAlpha)
            this.solveBending()
            for (const [a, b, rest] of this.cons) this.solve(a, b, rest)
            if (this.dragging) this.solveEdges()
            this.solveMaxStretch()
        }
        const h = this.get(this.hole)
        const e = this.get(ROPE_NODES)
        const dir = norm(sub(e, h))
        this.set(ROPE_NODES, add(h, mul(dir, CLIP_LEN)), false)
    }

    solveRope(s: number, alpha: number) {
        const a = s
        const b = s + 1
        const wa = this.inv[a]
        const wb = this.inv[b]
        const w = wa + wb
        if (w === 0) return
        const ka = a * 3
        const kb = b * 3
        const dx = this.pos[kb] - this.pos[ka]
        const dy = this.pos[kb + 1] - this.pos[ka + 1]
        const dz = this.pos[kb + 2] - this.pos[ka + 2]
        const d = Math.hypot(dx, dy, dz) || 1e-6
        const C = d - this.seg
        const comp = C < 0 ? alpha * 0.2 : alpha
        const nx = dx / d
        const ny = dy / d
        const nz = dz / d
        const relv =
            nx *
                (this.pos[kb] -
                    this.prev[kb] -
                    (this.pos[ka] - this.prev[ka])) +
            ny *
                (this.pos[kb + 1] -
                    this.prev[kb + 1] -
                    (this.pos[ka + 1] - this.prev[ka + 1])) +
            nz *
                (this.pos[kb + 2] -
                    this.prev[kb + 2] -
                    (this.pos[ka + 2] - this.prev[ka + 2]))
        // XPBD dashpot along the webbing: contraction is damped a little more
        const gamma = relv < 0 ? 1.5 : 0.3
        const dl =
            (-C - comp * this.ropeLambda[s] - gamma * relv) /
            ((1 + gamma) * w + comp)
        this.ropeLambda[s] += dl
        this.pos[ka] -= nx * wa * dl
        this.pos[ka + 1] -= ny * wa * dl
        this.pos[ka + 2] -= nz * wa * dl
        this.pos[kb] += nx * wb * dl
        this.pos[kb + 1] += ny * wb * dl
        this.pos[kb + 2] += nz * wb * dl
    }

    solve(a: number, b: number, rest: number) {
        const wa = this.inv[a]
        const wb = this.inv[b]
        const w = wa + wb
        if (w === 0) return
        const ka = a * 3
        const kb = b * 3
        const dx = this.pos[kb] - this.pos[ka]
        const dy = this.pos[kb + 1] - this.pos[ka + 1]
        const dz = this.pos[kb + 2] - this.pos[ka + 2]
        const d = Math.hypot(dx, dy, dz) || 1e-6
        const diff = (d - rest) / (d * w)
        this.pos[ka] += dx * wa * diff
        this.pos[ka + 1] += dy * wa * diff
        this.pos[ka + 2] += dz * wa * diff
        this.pos[kb] -= dx * wb * diff
        this.pos[kb + 1] -= dy * wb * diff
        this.pos[kb + 2] -= dz * wb * diff
    }

    // woven webbing resists sharp folds: keep every other node apart when slack
    solveBending() {
        const minD = this.seg * 1.75
        for (let i = 0; i < ROPE_NODES - 1; i++) {
            const a = i
            const b = i + 2
            const wa = this.inv[a]
            const wb = this.inv[b]
            const w = wa + wb
            if (w === 0) continue
            const ka = a * 3
            const kb = b * 3
            const dx = this.pos[kb] - this.pos[ka]
            const dy = this.pos[kb + 1] - this.pos[ka + 1]
            const dz = this.pos[kb + 2] - this.pos[ka + 2]
            const d = Math.hypot(dx, dy, dz) || 1e-6
            if (d >= minD) continue
            const diff = ((d - minD) / (d * w)) * 0.35
            this.pos[ka] += dx * wa * diff
            this.pos[ka + 1] += dy * wa * diff
            this.pos[ka + 2] += dz * wa * diff
            this.pos[kb] -= dx * wb * diff
            this.pos[kb + 1] -= dy * wb * diff
            this.pos[kb + 2] -= dz * wb * diff
        }
    }

    // the pointer can't pull the badge outside the component. For card grabs the limit also
    // leaves room for the rest of the card around the grabbed spot, so it is never squeezed
    clampTargetToView() {
        const D = this.camD
        const t = this.smoothTarget
        const st = D / (D - t[2])
        let tx = t[0] * st
        let ty = t[1] * st
        const xm = Math.max(0, this.viewHW - EDGE_MARGIN)
        const ym = Math.max(0, this.viewHH - EDGE_MARGIN)
        let eL = 0,
            eR = 0,
            eB = 0,
            eT = 0
        if (this.dragKind === "card") {
            const g = this.grabPoint()
            const sg = D / (D - g[2])
            const gx = g[0] * sg
            const gy = g[1] * sg
            for (let c = 0; c < 4; c++) {
                const k = (this.card0 + c) * 3
                const sc = D / (D - this.pos[k + 2])
                const px = this.pos[k] * sc
                const py = this.pos[k + 1] * sc
                eL = Math.max(eL, gx - px)
                eR = Math.max(eR, px - gx)
                eB = Math.max(eB, gy - py)
                eT = Math.max(eT, py - gy)
            }
        }
        const x0 = -xm + eL
        const x1 = xm - eR
        tx = x0 <= x1 ? Math.max(x0, Math.min(x1, tx)) : (x0 + x1) / 2
        const y0 = -ym + eB
        const y1 = ym - eT
        ty = y0 <= y1 ? Math.max(y0, Math.min(y1, ty)) : Math.max(y0, ty)
        t[0] = tx / st
        t[1] = ty / st
    }

    // while dragging, the component's edges act as walls: the whole card is pushed back
    // inside as one piece (pushing single corners would twist it edge-on)
    solveEdges() {
        let left = 0,
            right = 0,
            bottom = 0,
            top = 0
        for (let c = 0; c < 4; c++) {
            const k = (this.card0 + c) * 3
            const s = (this.camD - this.pos[k + 2]) / this.camD
            const xm = (this.viewHW - EDGE_MARGIN) * s
            const ym = (this.viewHH - EDGE_MARGIN) * s
            left = Math.min(left, this.pos[k] + xm)
            right = Math.max(right, this.pos[k] - xm)
            bottom = Math.min(bottom, this.pos[k + 1] + ym)
            top = Math.max(top, this.pos[k + 1] - ym)
        }
        // if the card is wider/taller than the space, leave that axis alone
        const dx = left < 0 && right > 0 ? 0 : left < 0 ? -left : -right
        const dy =
            bottom < 0
                ? -bottom
                : top > 0 && this.viewHH - EDGE_MARGIN > CARD_H * 0.55
                  ? -top
                  : 0
        if (dx === 0 && dy === 0) return
        for (let c = 0; c < CARD_LOCAL.length; c++) {
            const k = (this.card0 + c) * 3
            this.pos[k] += dx
            this.pos[k + 1] += dy
        }
    }

    // long-range attachment: keeps the webbing from stretching under load
    solveMaxStretch() {
        const a = this.anchor
        for (let i = 1; i <= ROPE_NODES; i++) {
            const max = i * this.seg * 1.012
            const k = i * 3
            const dx = this.pos[k] - a[0]
            const dy = this.pos[k + 1] - a[1]
            const dz = this.pos[k + 2] - a[2]
            const d = Math.hypot(dx, dy, dz)
            if (d > max) {
                const s = max / d
                this.pos[k] = a[0] + dx * s
                this.pos[k + 1] = a[1] + dy * s
                this.pos[k + 2] = a[2] + dz * s
            }
        }
    }

    reach() {
        const rope = (this.base + this.maxFeed) * 0.995
        if (this.dragKind === "strap") return rope - this.grabFromEnd
        return rope + CLIP_LEN + this.grabToHole()
    }

    dragWeights(): { idx: number[]; w: number[] } {
        if (this.dragKind === "strap") {
            const t = this.dragNodeT
            const i = this.dragNode
            return { idx: [i, i + 1], w: [1 - t, t] }
        }
        const [u, v] = this.dragUV
        const c = this.card0
        return {
            idx: [c, c + 1, c + 2, c + 3],
            w: [(1 - u) * v, u * v, u * (1 - v), (1 - u) * (1 - v)],
        }
    }

    grabPoint(): V3 {
        const { idx, w } = this.dragWeights()
        let p: V3 = [0, 0, 0]
        idx.forEach((i, k) => (p = add(p, mul(this.get(i), w[k]))))
        return p
    }

    solveDrag(alpha: number) {
        const { idx, w } = this.dragWeights()
        const p = this.grabPoint()
        const dvec = sub(this.smoothTarget, p)
        const C = len(dvec)
        if (C < 1e-7) return
        const n = mul(dvec, 1 / C)
        let wsum = 0
        idx.forEach((i, k) => (wsum += w[k] * w[k] * this.inv[i]))
        if (wsum === 0) return
        // XPBD: soft spring pulling the grabbed point toward the pointer
        const dl = (C - alpha * this.dragLambda) / (wsum + alpha)
        this.dragLambda += dl
        idx.forEach((i, k) => {
            const f = w[k] * this.inv[i] * dl
            this.pos[i * 3] += n[0] * f
            this.pos[i * 3 + 1] += n[1] * f
            this.pos[i * 3 + 2] += n[2] * f
        })
    }

    // letting go after a hard throw: keep the momentum lively, but never fling the badge out of view
    release(maxSpeed: number) {
        let vx = 0,
            vy = 0,
            vz = 0,
            m = 0
        for (let k = 0; k < CARD_LOCAL.length; k++) {
            const i = this.card0 + k
            const w = 1 / this.inv[i]
            vx += (this.pos[i * 3] - this.prev[i * 3]) * w
            vy += (this.pos[i * 3 + 1] - this.prev[i * 3 + 1]) * w
            vz += (this.pos[i * 3 + 2] - this.prev[i * 3 + 2]) * w
            m += w
        }
        const v = Math.hypot(vx, vy, vz) / m
        if (v <= maxSpeed) return
        const s = maxSpeed / v
        for (let i = 1; i < this.n; i++) {
            for (let c = 0; c < 3; c++) {
                const k = i * 3 + c
                this.prev[k] = this.pos[k] - (this.pos[k] - this.prev[k]) * s
            }
        }
    }

    cardFrame() {
        const c0 = this.get(this.card0)
        const c1 = this.get(this.card0 + 1)
        const c2 = this.get(this.card0 + 2)
        const c3 = this.get(this.card0 + 3)
        const center = mul(add(add(c0, c1), add(c2, c3)), 0.25)
        const x = norm(add(sub(c1, c0), sub(c2, c3)))
        const yT = add(sub(c0, c3), sub(c1, c2))
        const z = norm(cross(x, yT))
        const y = cross(z, x)
        return { center, x, y, z }
    }

    energy() {
        let m = 0
        for (let i = 1; i < this.n; i++) {
            const k = i * 3
            m = Math.max(
                m,
                Math.hypot(
                    this.pos[k] - this.prev[k],
                    this.pos[k + 1] - this.prev[k + 1],
                    this.pos[k + 2] - this.prev[k + 2]
                )
            )
        }
        return m
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Engine
// ─────────────────────────────────────────────────────────────────────────────

const METALS: Record<string, { c: string; r: number }> = {
    Silver: { c: "#D9DBDF", r: 0.18 },
    Gunmetal: { c: "#5A5D63", r: 0.28 },
    Gold: { c: "#E2B866", r: 0.22 },
    Black: { c: "#1E1F22", r: 0.35 },
}

type Engine = {
    setParams: (p: Params) => void
    setDesign: (p: LanyardProps) => void
    destroy: () => void
}

async function createEngine(
    canvas: HTMLCanvasElement,
    opts: { live: boolean; onFirstFrame?: () => void }
): Promise<Engine | null> {
    // The engine is built across several macrotasks so shader compilation and mesh
    // setup never stack into one long main-thread task (mobile TBT).
    const phase = () => new Promise<void>((r) => setTimeout(r, 0))
    await phase()
    const maybeGl = canvas.getContext("webgl2", {
        antialias: true,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
    }) as WebGL2RenderingContext | null
    if (!maybeGl) return null
    const gl: WebGL2RenderingContext = maybeGl
    await phase()

    let params: Params = { ...DEFAULTS }
    const sim = new Sim()
    let initialized = false
    let raf = 0
    let firstFrameDone = false
    let last = 0
    let acc = 0
    let visible = true
    let still = 0
    let destroyed = false
    let aspect = 1
    let viewH = 2
    let camD = 4
    const cam: V3 = [0, 0, 4]
    let vp = new Float32Array(16)

    // programs (one compile per task: each is the heaviest single step)
    const card = compile(gl, CARD_VS, CARD_FS)
    await phase()
    const metal = compile(gl, METAL_VS, METAL_FS)
    await phase()
    const strap = compile(gl, STRAP_VS, STRAP_FS)
    await phase()
    const shadow = compile(gl, SHADOW_VS, SHADOW_FS)
    await phase()

    // card buffers
    const cm = buildCardMeshes()
    const cardVAO = (data: Float32Array) => {
        const vao = gl.createVertexArray()!
        gl.bindVertexArray(vao)
        const b = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
        const lp = gl.getAttribLocation(card.p, "aPos")
        const ln = gl.getAttribLocation(card.p, "aNrm")
        gl.enableVertexAttribArray(lp)
        gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 20, 0)
        gl.enableVertexAttribArray(ln)
        gl.vertexAttribPointer(ln, 2, gl.FLOAT, false, 20, 12)
        return vao
    }
    const faceVAO = cardVAO(cm.face)
    const faceCount = cm.face.length / 5
    const sideVAO = cardVAO(cm.side)

    // metal hardware: split ring, strap-end crimp, eyelet
    const metalPart = (data: Float32Array) => {
        const vao = gl.createVertexArray()!
        gl.bindVertexArray(vao)
        const b = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
        const lp = gl.getAttribLocation(metal.p, "aPos")
        const ln = gl.getAttribLocation(metal.p, "aNrm")
        gl.enableVertexAttribArray(lp)
        gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 24, 0)
        gl.enableVertexAttribArray(ln)
        gl.vertexAttribPointer(ln, 3, gl.FLOAT, false, 24, 12)
        return { vao, count: data.length / 6 }
    }
    const ringPart = metalPart(buildRingMesh())
    const crimpPart = metalPart(buildCrimpMesh())
    const grommetPart = metalPart(buildGrommetMesh())
    await phase()

    // strap (dynamic): position, normal, uv, width axis
    const STRAP_MAX = 400
    const STRAP_STRIDE = 11
    const strapData = new Float32Array(STRAP_MAX * 2 * STRAP_STRIDE)
    const strapVAO = gl.createVertexArray()!
    gl.bindVertexArray(strapVAO)
    const strapBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, strapBuf)
    gl.bufferData(gl.ARRAY_BUFFER, strapData.byteLength, gl.DYNAMIC_DRAW)
    {
        const lp = gl.getAttribLocation(strap.p, "aPos")
        const ln = gl.getAttribLocation(strap.p, "aNrm")
        const lu = gl.getAttribLocation(strap.p, "aUV")
        const lw = gl.getAttribLocation(strap.p, "aWid")
        const st = STRAP_STRIDE * 4
        gl.enableVertexAttribArray(lp)
        gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, st, 0)
        gl.enableVertexAttribArray(ln)
        gl.vertexAttribPointer(ln, 3, gl.FLOAT, false, st, 12)
        gl.enableVertexAttribArray(lu)
        gl.vertexAttribPointer(lu, 2, gl.FLOAT, false, st, 24)
        gl.enableVertexAttribArray(lw)
        gl.vertexAttribPointer(lw, 3, gl.FLOAT, false, st, 32)
    }

    // shadow quad
    const shadowVAO = gl.createVertexArray()!
    gl.bindVertexArray(shadowVAO)
    const sb = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, sb)
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
    )
    {
        const lp = gl.getAttribLocation(shadow.p, "aPos")
        gl.enableVertexAttribArray(lp)
        gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 8, 0)
    }
    gl.bindVertexArray(null)

    // textures
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic")
    const makeTex = (repeat: boolean) => {
        const t = gl.createTexture()!
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            1,
            1,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            new Uint8Array([40, 40, 40, 255])
        )
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_WRAP_T,
            repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
        )
        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_MIN_FILTER,
            gl.LINEAR_MIPMAP_LINEAR
        )
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        if (aniso)
            gl.texParameterf(
                gl.TEXTURE_2D,
                aniso.TEXTURE_MAX_ANISOTROPY_EXT,
                Math.min(
                    16,
                    gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)
                )
            )
        return t
    }
    const frontTex = makeTex(false)
    const backTex = makeTex(false)
    const reliefTex = makeTex(false)
    let reliefOn = false
    const strapTex = makeTex(true)
    const strapHeightTex = makeTex(true)
    let strapTile = 0.4
    let strapTexel = [1 / STRAP_TEX_W, 1 / 1024]
    const upload = (t: WebGLTexture, c: HTMLCanvasElement) => {
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        // premultiplied so transparent video windows composite cleanly in the shader
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
        gl.generateMipmap(gl.TEXTURE_2D)
    }

    // ── video (background / photo) ───────────────────────────────────────────
    type VideoSlot = {
        url: string
        el: HTMLVideoElement
        ready: boolean
        dirty: boolean
        failed: boolean
        frameCb: boolean
    }
    const videoTex = { bg: makeTex(false), photo: makeTex(false) }
    const videos: { bg: VideoSlot | null; photo: VideoSlot | null } = {
        bg: null,
        photo: null,
    }
    const cardVideo = { bg: false, photo: false, mono: false }
    let lastDesign: LanyardProps | null = null
    const disposeVideo = (v: VideoSlot) => {
        v.el.pause()
        v.el.removeAttribute("src")
        v.el.load()
    }
    function setVideo(key: "bg" | "photo", url: string | null) {
        const cur = videos[key]
        if (cur && cur.url === url) return
        if (cur) disposeVideo(cur)
        videos[key] = null
        if (!url) return
        const el = document.createElement("video")
        el.crossOrigin = "anonymous"
        el.muted = true
        el.defaultMuted = true
        el.loop = true
        el.playsInline = true
        el.preload = "auto"
        el.setAttribute("muted", "")
        el.setAttribute("playsinline", "")
        const slot: VideoSlot = {
            url,
            el,
            ready: false,
            dirty: true,
            failed: false,
            frameCb: false,
        }
        const anyEl = el as HTMLVideoElement & {
            requestVideoFrameCallback?: (cb: (now: number, meta: unknown) => void) => number
        }
        if (typeof anyEl.requestVideoFrameCallback === "function") {
            slot.frameCb = true
            const tick = () => {
                if (videos[key] !== slot) return
                slot.dirty = true
                anyEl.requestVideoFrameCallback(tick)
            }
            anyEl.requestVideoFrameCallback(tick)
        }
        el.addEventListener("loadeddata", () => {
            if (videos[key] !== slot) return
            slot.ready = true
            slot.dirty = true
            wake()
        })
        el.addEventListener("error", () => {
            if (videos[key] !== slot) return
            videoFailed(slot)
        })
        el.src = url
        videos[key] = slot
        if (opts.live && visible) el.play().catch(() => {})
    }
    // a video that can't load or be used by WebGL (e.g. no CORS) falls back to the image/colour
    function videoFailed(slot: VideoSlot) {
        if (slot.failed) return
        slot.failed = true
        if (lastDesign) setDesignInternal(lastDesign)
    }
    const playing = () =>
        [videos.bg, videos.photo].some(
            (v) => v && v.ready && !v.failed && !v.el.paused
        )
    function syncVideoPlayback() {
        for (const v of [videos.bg, videos.photo]) {
            if (!v || v.failed) continue
            if (opts.live && visible) v.el.play().catch(() => {})
            else v.el.pause()
        }
    }
    function uploadVideos() {
        // use a spare texture unit so uploads never replace the card/strap textures bound for drawing
        gl.activeTexture(gl.TEXTURE4)
        for (const key of ["bg", "photo"] as const) {
            const v = videos[key]
            if (!v || !v.ready || v.failed || v.el.readyState < 2) continue
            if (!v.dirty && (v.frameCb || v.el.paused)) continue
            v.dirty = false
            try {
                gl.bindTexture(gl.TEXTURE_2D, videoTex[key])
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
                gl.texImage2D(
                    gl.TEXTURE_2D,
                    0,
                    gl.RGBA,
                    gl.RGBA,
                    gl.UNSIGNED_BYTE,
                    v.el
                )
                gl.generateMipmap(gl.TEXTURE_2D)
            } catch {
                videoFailed(v)
            }
        }
        gl.activeTexture(gl.TEXTURE0)
    }
    // object-fit: cover mapping from a rect (in texture pixels) to video uv
    const coverMap = (v: VideoSlot | null, rw: number, rh: number) => {
        const vw = v?.el.videoWidth || 1
        const vh = v?.el.videoHeight || 1
        const s = Math.max(rw / vw, rh / vh)
        const sx = rw / (vw * s)
        const sy = rh / (vh * s)
        return [sx, sy, (1 - sx) / 2, (1 - sy) / 2]
    }

    // ── layout ───────────────────────────────────────────────────────────────
    const restCenter = (): V3 => {
        const cy = viewH / 2 - (params.cardPosition / 100) * viewH
        const cx = (params.anchorX / 100 - 0.5) * viewH * aspect
        return [cx, cy, 0]
    }
    const anchorPos = (): V3 => [
        (params.anchorX / 100 - 0.5) * viewH * aspect,
        viewH / 2 + 0.55,
        0,
    ]
    const ropeLength = () => {
        const a = anchorPos()
        const holeY = restCenter()[1] + HOLE_Y
        return Math.max(0.3, a[1] - holeY - CLIP_LEN)
    }

    // Effective pixel density: device pixels × browser/pinch zoom × any CSS scale
    // (e.g. Framer's canvas zoom), capped so the drawing buffer stays reasonable.
    const maxSide = Math.min(
        8192,
        gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096
    )
    function bufferSize() {
        const w = canvas.clientWidth || 1
        const h = canvas.clientHeight || 1
        const rect = canvas.getBoundingClientRect()
        const cssScale = rect.width > 0 ? rect.width / w : 1
        const pinch = window.visualViewport?.scale || 1
        const base = window.devicePixelRatio || 1
        let dpr = base * Math.max(1, cssScale * pinch)
        dpr = Math.ceil(dpr * 2) / 2
        const maxDpr =
            window.innerWidth < 1024 ||
            window.matchMedia?.("(pointer: coarse)").matches
                ? 1.5
                : 2
        dpr = Math.max(1, Math.min(dpr, maxDpr))
        const maxPixels = 4096 * 4096
        if (w * h * dpr * dpr > maxPixels) dpr = Math.sqrt(maxPixels / (w * h))
        dpr = Math.min(dpr, maxSide / w, maxSide / h)
        return {
            w,
            h,
            bw: Math.max(1, Math.round(w * dpr)),
            bh: Math.max(1, Math.round(h * dpr)),
        }
    }
    function checkResolution() {
        const { bw, bh } = bufferSize()
        if (
            Math.abs(canvas.width - bw) > 1 ||
            Math.abs(canvas.height - bh) > 1
        ) {
            canvas.width = bw
            canvas.height = bh
            return true
        }
        return false
    }

    function layout() {
        const { w, h, bw, bh } = bufferSize()
        if (canvas.width !== bw || canvas.height !== bh) {
            canvas.width = bw
            canvas.height = bh
        }
        aspect = w / h
        viewH = 1 / Math.max(0.15, params.cardSize / 100)
        camD = viewH / 2 / Math.tan(FOV / 2)
        cam[2] = camD
        const f = 1 / Math.tan(FOV / 2)
        const near = 0.05
        const far = camD + 20
        const nf = 1 / (near - far)
        // projection * view(translate -camD)
        const P = new Float32Array([
            f / aspect,
            0,
            0,
            0,
            0,
            f,
            0,
            0,
            0,
            0,
            (far + near) * nf,
            -1,
            0,
            0,
            2 * far * near * nf,
            0,
        ])
        P[12] = P[8] * 0 + P[12]
        P[14] = P[10] * -camD + P[14]
        P[15] = P[11] * -camD + P[15]
        vp = P
        sim.viewHW = (viewH * aspect) / 2
        sim.viewHH = viewH / 2
        sim.camD = camD
        updatePullLimit()
        if (!initialized) {
            sim.init(
                anchorPos(),
                ropeLength(),
                restCenter(),
                opts.live && params.dropIn
            )
            initialized = true
            if (!opts.live) settle(5)
        } else {
            sim.setRope(anchorPos(), ropeLength())
        }
    }

    // pulling down can bring the badge at most to the bottom edge; Pull Range sets how far of that
    function updatePullLimit() {
        const room = restCenter()[1] - CARD_H / 2 + viewH / 2 - EDGE_MARGIN
        sim.maxFeed = Math.max(0.04, room * (0.25 + 0.75 * params.pullRange))
    }

    function settle(seconds: number) {
        const steps = Math.round(seconds / STEP)
        for (let i = 0; i < steps; i++)
            sim.step(STEP, gravityValue(), dampingValue(), 0)
    }
    const gravityValue = () => 22 * params.gravity
    const dampingValue = () => 0.25 + params.damping * 3.2

    // ── input ────────────────────────────────────────────────────────────────
    function ray(clientX: number, clientY: number) {
        const r = canvas.getBoundingClientRect()
        const nx = ((clientX - r.left) / r.width) * 2 - 1
        const ny = -(((clientY - r.top) / r.height) * 2 - 1)
        const t = Math.tan(FOV / 2)
        const dir = norm([nx * t * aspect, ny * t, -1])
        return { o: [cam[0], cam[1], cam[2]] as V3, d: dir }
    }
    function hitCard(clientX: number, clientY: number) {
        const { o, d } = ray(clientX, clientY)
        const f = sim.cardFrame()
        const denom = dot(d, f.z)
        if (Math.abs(denom) < 1e-4) return null
        const t = dot(sub(f.center, o), f.z) / denom
        if (t <= 0) return null
        const p = add(o, mul(d, t))
        const lx = dot(sub(p, f.center), f.x)
        const ly = dot(sub(p, f.center), f.y)
        if (Math.abs(lx) > CARD_W / 2 || Math.abs(ly) > CARD_H / 2) return null
        return { p, u: lx / CARD_W + 0.5, v: ly / CARD_H + 0.5 }
    }
    let dragZ = 0
    let pointerId = -1
    const targetFromPointer = (x: number, y: number): V3 => {
        const { o, d } = ray(x, y)
        const t = (dragZ - o[2]) / d[2]
        return add(o, mul(d, t))
    }
    const toScreen = (p: V3) => {
        const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]
        const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]
        const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]
        const r = canvas.getBoundingClientRect()
        return {
            x: r.left + ((x / w) * 0.5 + 0.5) * r.width,
            y: r.top + (1 - ((y / w) * 0.5 + 0.5)) * r.height,
            w,
        }
    }
    function hitStrap(clientX: number, clientY: number) {
        const r = canvas.getBoundingClientRect()
        const pxPerUnit = r.height / viewH
        const tol = Math.max(14, STRAP_W * pxPerUnit * 0.75)
        let best: { node: number; t: number; dist: number } | null = null
        let prevS = toScreen(sim.get(0))
        for (let i = 0; i < ROPE_NODES; i++) {
            const nextS = toScreen(sim.get(i + 1))
            const ex = nextS.x - prevS.x
            const ey = nextS.y - prevS.y
            const l2 = ex * ex + ey * ey || 1
            const t = Math.max(
                0,
                Math.min(
                    1,
                    ((clientX - prevS.x) * ex + (clientY - prevS.y) * ey) / l2
                )
            )
            const dx = prevS.x + ex * t - clientX
            const dy = prevS.y + ey * t - clientY
            const dist = Math.hypot(dx, dy)
            if (dist < tol && (!best || dist < best.dist))
                best = { node: i, t, dist }
            prevS = nextS
        }
        if (!best) return null
        // never grab the fixed anchor itself
        if (best.node === 0 && best.t < 0.5)
            best = { node: 0, t: 0.5, dist: best.dist }
        const pa = sim.get(best.node)
        const pb = sim.get(best.node + 1)
        const p = add(mul(pa, 1 - best.t), mul(pb, best.t))
        return { node: best.node, t: best.t, p }
    }
    const rootStyle = document.documentElement.style
    const bodyStyle = document.body.style
    let prevUserSelect = ""
    const startDrag = (e: PointerEvent, z: number) => {
        e.preventDefault()
        pointerId = e.pointerId
        prevUserSelect = bodyStyle.userSelect
        bodyStyle.userSelect = "none"
        dragZ = z
        sim.dragTarget = targetFromPointer(e.clientX, e.clientY)
        sim.smoothTarget = sim.dragTarget
        sim.dragging = true
        canvas.style.cursor = "grabbing"
        rootStyle.cursor = "grabbing"
        window.dispatchEvent(new CustomEvent("lanyard", { detail: "grab" })) // heard by SoundToggle
        wake()
    }
    // Input is read at the window level so the badge stays draggable even when other
    // layers (headlines, grids, overlays) sit on top of it. Links and form controls keep working.
    const insideCanvas = (x: number, y: number) => {
        const r = canvas.getBoundingClientRect()
        return (
            r.width > 0 &&
            r.height > 0 &&
            x >= r.left &&
            x <= r.right &&
            y >= r.top &&
            y <= r.bottom
        )
    }
    const interactive = (t: EventTarget | null) =>
        t instanceof Element &&
        t !== canvas &&
        !!t.closest(
            "a, button, input, select, textarea, label, [role='button']"
        )
    const hits = (x: number, y: number) =>
        insideCanvas(x, y) && !!(hitCard(x, y) || hitStrap(x, y))
    const onDown = (e: PointerEvent) => {
        if (!opts.live || e.button > 0 || sim.dragging) return
        if (!insideCanvas(e.clientX, e.clientY) || interactive(e.target)) return
        const h = hitCard(e.clientX, e.clientY)
        if (h) {
            sim.dragKind = "card"
            sim.dragUV = [h.u, h.v]
            startDrag(e, h.p[2])
            return
        }
        const s = hitStrap(e.clientX, e.clientY)
        if (s) {
            sim.grabStrap(s.node, s.t)
            startDrag(e, s.p[2])
        }
    }
    const onMove = (e: PointerEvent) => {
        if (!opts.live) return
        if (sim.dragging && e.pointerId === pointerId) {
            sim.dragTarget = targetFromPointer(e.clientX, e.clientY)
            wake()
        }
    }
    // hover cursor, also when the pointer is over a layer stacked above the canvas
    let hoverCursor = false
    const setHover = (on: boolean) => {
        if (on === hoverCursor) return
        hoverCursor = on
        canvas.style.cursor = on ? "grab" : ""
        rootStyle.cursor = on ? "grab" : ""
    }
    const onHover = (e: PointerEvent) => {
        if (!opts.live || sim.dragging || e.pointerType !== "mouse") return
        setHover(hits(e.clientX, e.clientY) && !interactive(e.target))
    }
    const onUp = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return
        sim.dragging = false
        sim.release(8.5 * STEP)
        window.dispatchEvent(new CustomEvent("lanyard", { detail: "release" }))
        pointerId = -1
        rootStyle.cursor = ""
        bodyStyle.userSelect = prevUserSelect
        hoverCursor = false
        setHover(e.pointerType === "mouse" && hits(e.clientX, e.clientY))
        wake()
    }
    const onTouchStart = (e: TouchEvent) => {
        const t = e.touches[0]
        if (
            opts.live &&
            t &&
            !interactive(e.target) &&
            hits(t.clientX, t.clientY)
        )
            e.preventDefault()
    }
    window.addEventListener("pointerdown", onDown, true)
    window.addEventListener("pointermove", onHover, { passive: true })
    window.addEventListener("touchstart", onTouchStart, {
        capture: true,
        passive: false,
    })
    // the canvas itself ignores the pointer (text beneath stays selectable); drags are tracked on the window
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)

    const ro = new ResizeObserver(() => {
        layout()
        wake()
    })
    ro.observe(canvas)
    const io = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting)
        syncVideoPlayback()
        if (visible) wake()
    })
    io.observe(canvas)
    // tab hidden: stop the loop outright; the IntersectionObserver path above keeps
    // the offscreen rule, and both must be satisfied again before frames resume
    const onVisibility = () => {
        if (document.hidden) {
            if (raf) {
                cancelAnimationFrame(raf)
                raf = 0
            }
        } else if (visible) {
            wake()
        }
    }
    document.addEventListener("visibilitychange", onVisibility)
    // zoom (browser, pinch, or editor canvas) does not always resize the element,
    // so re-check the drawing resolution on viewport changes and periodically while idle
    const onZoom = () => {
        if (checkResolution()) {
            if (raf) return
            render()
        }
    }
    window.addEventListener("resize", onZoom)
    window.visualViewport?.addEventListener("resize", onZoom)
    const zoomTimer = window.setInterval(() => {
        if (!raf && visible) onZoom()
    }, 400)

    // ── render ───────────────────────────────────────────────────────────────
    function setLighting(u: Record<string, WebGLUniformLocation | null>) {
        const a = (params.lightAngle * Math.PI) / 180
        const key = norm([Math.sin(a) * 0.75, Math.cos(a) * 0.75, 0.7])
        const rc = restCenter()
        const kp = add(rc, mul(key, 3.4))
        const I = params.lightIntensity
        gl.uniform3fv(u.uKeyDir, key)
        gl.uniform3fv(u.uKeyPos, kp)
        gl.uniform3f(u.uKeyCol, 1.0 * I, 0.965 * I, 0.92 * I)
        gl.uniform1f(u.uAmbient, 0.3 * (0.6 + I * 0.4))
        gl.uniform1f(u.uExposure, 1.05)
        gl.uniform3fv(u.uCam, cam)
        // two softboxes: a large warm key and a cool overhead fill
        const fillDir = norm([-key[0] * 0.4, 0.95, 0.45])
        const boxes = [
            {
                c: add(rc, mul(key, 3.6)),
                n: mul(key, -1),
                s: [0.95, 0.6],
                i: 5.2,
            },
            {
                c: add(rc, mul(fillDir, 3.4)),
                n: mul(fillDir, -1),
                s: [1.8, 0.5],
                i: 0.9,
            },
        ]
        const C: number[] = [],
            U: number[] = [],
            Vv: number[] = [],
            Nn: number[] = [],
            S: number[] = [],
            Ii: number[] = []
        for (const b of boxes) {
            const up: V3 = Math.abs(b.n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]
            const uu = norm(cross(up, b.n))
            const vv = cross(b.n, uu)
            C.push(...b.c)
            U.push(...uu)
            Vv.push(...vv)
            Nn.push(...b.n)
            S.push(...b.s)
            Ii.push(b.i)
        }
        gl.uniform3fv(u["uBoxC[0]"], C)
        gl.uniform3fv(u["uBoxU[0]"], U)
        gl.uniform3fv(u["uBoxV[0]"], Vv)
        gl.uniform3fv(u["uBoxN[0]"], Nn)
        gl.uniform2fv(u["uBoxS[0]"], S)
        gl.uniform1fv(u["uBoxI[0]"], Ii)
        return key
    }

    function buildStrap(ringX: V3, ropeEnd: V3, down: V3) {
        const pts: V3[] = []
        for (let i = 0; i < ROPE_NODES; i++) pts.push(sim.get(i))
        pts.push(ropeEnd)
        const curve = catmull(pts, 6)
        // the webbing continues into the metal end crimp
        curve.push(
            add(ropeEnd, mul(down, 0.012)),
            add(ropeEnd, mul(down, 0.03))
        )
        const n = Math.min(curve.length, STRAP_MAX)
        const T: V3[] = []
        for (let i = 0; i < n; i++)
            T.push(
                norm(
                    sub(
                        curve[Math.min(n - 1, i + 1)],
                        curve[Math.max(0, i - 1)]
                    )
                )
            )
        // parallel transport a width axis down the strap
        const W: V3[] = []
        let w = norm(sub([1, 0, 0], mul(T[0], dot([1, 0, 0], T[0]))))
        for (let i = 0; i < n; i++) {
            w = norm(sub(w, mul(T[i], dot(w, T[i]))))
            W.push(w)
        }
        // twist so the end lines up with the crimp and ring
        const tEnd = T[n - 1]
        const target = norm(sub(ringX, mul(tEnd, dot(ringX, tEnd))))
        let ang = Math.atan2(
            dot(cross(W[n - 1], target), tEnd),
            dot(W[n - 1], target)
        )
        // pick the winding that matches how far the card has actually turned,
        // so extra twists unwind as the strap's torsion turns the card back
        const want = -sim.yaw
        while (ang - want > Math.PI) ang -= Math.PI * 2
        while (ang - want < -Math.PI) ang += Math.PI * 2
        let s = 0
        const lengths = [0]
        for (let i = 1; i < n; i++) {
            s += len(sub(curve[i], curve[i - 1]))
            lengths.push(s)
        }
        const total = s || 1
        const half = STRAP_W / 2
        let o = 0
        for (let i = 0; i < n; i++) {
            const t = lengths[i] / total
            const wi = rotateAround(W[i], T[i], ang * t * t)
            const nrm = cross(T[i], wi)
            // print is fixed to the webbing, measured from the lower end, so pulled strap
            // slides into view instead of the artwork stretching
            const v = (lengths[i] - total) / strapTile
            for (const side of [-1, 1]) {
                const p = add(curve[i], mul(wi, half * side))
                strapData[o++] = p[0]
                strapData[o++] = p[1]
                strapData[o++] = p[2]
                strapData[o++] = nrm[0]
                strapData[o++] = nrm[1]
                strapData[o++] = nrm[2]
                strapData[o++] = side < 0 ? 0 : 1
                strapData[o++] = v
                strapData[o++] = wi[0]
                strapData[o++] = wi[1]
                strapData[o++] = wi[2]
            }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, strapBuf)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, strapData, 0, o)
        return n * 2
    }

    function render() {
        uploadVideos()
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        const f = sim.cardFrame()
        const hole = sim.get(sim.hole)
        // ring frame: y points from the strap end down to the card hole
        const ringY = norm(sub(hole, sim.get(ROPE_NODES)))
        const ropeEnd = sub(hole, mul(ringY, CLIP_LEN))
        const ringX = norm(sub(f.x, mul(ringY, dot(f.x, ringY))))
        const ringZ = cross(ringX, ringY)
        const ringC = sub(hole, mul(ringY, RING_R + HOLE_R - RING_WIRE))

        // shadow on a virtual backdrop
        if (params.shadow && params.shadowOpacity > 0) {
            const a = (params.lightAngle * Math.PI) / 180
            const L = norm([Math.sin(a) * 0.75, Math.cos(a) * 0.75, 0.7])
            const zb = -0.38
            const proj = (p: V3): V3 => sub(p, mul(L, (p[2] - zb) / L[2]))
            const c = proj(f.center)
            const px = sub(proj(add(f.center, f.x)), c)
            const py = sub(proj(add(f.center, f.y)), c)
            gl.disable(gl.DEPTH_TEST)
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
            gl.useProgram(shadow.p)
            gl.uniformMatrix4fv(shadow.u.uVP, false, vp)
            gl.uniformMatrix4fv(
                shadow.u.uModel,
                false,
                frameMatrix(px, py, [0, 0, 1], c)
            )
            const blur = 0.07 + 0.22 * Math.max(0, f.center[2] - zb)
            gl.uniform2f(
                shadow.u.uExt,
                CARD_W / 2 + blur * 2,
                CARD_H / 2 + blur * 2
            )
            gl.uniform2f(shadow.u.uHalf, CARD_W / 2, CARD_H / 2)
            gl.uniform1f(shadow.u.uBlur, blur)
            gl.uniform1f(shadow.u.uOpacity, params.shadowOpacity * 0.5)
            gl.bindVertexArray(shadowVAO)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            gl.disable(gl.BLEND)
        }

        gl.enable(gl.DEPTH_TEST)
        gl.depthFunc(gl.LEQUAL)
        gl.disable(gl.CULL_FACE)

        // strap
        const count = buildStrap(ringX, ropeEnd, ringY)
        gl.useProgram(strap.p)
        gl.uniformMatrix4fv(strap.u.uVP, false, vp)
        setLighting(strap.u)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, strapTex)
        gl.uniform1i(strap.u.uTex, 0)
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, strapHeightTex)
        gl.uniform1i(strap.u.uHeight, 1)
        gl.uniform2f(strap.u.uTexel, strapTexel[0], strapTexel[1])
        gl.bindVertexArray(strapVAO)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, count)

        // hardware: crimp on the strap end, split ring, eyelet in the card
        const m = METALS[params.clipFinish] || METALS.Gunmetal
        gl.useProgram(metal.p)
        gl.uniformMatrix4fv(metal.u.uVP, false, vp)
        setLighting(metal.u)
        gl.uniform3fv(
            metal.u.uBase,
            parseColor(m.c).map((v) => Math.pow(v, 2.2))
        )
        gl.uniform1f(metal.u.uRough, m.r)
        const drawPart = (
            part: { vao: WebGLVertexArrayObject; count: number },
            model: Float32Array
        ) => {
            gl.uniformMatrix4fv(metal.u.uModel, false, model)
            gl.bindVertexArray(part.vao)
            gl.drawArrays(gl.TRIANGLES, 0, part.count)
        }
        drawPart(crimpPart, frameMatrix(ringX, ringY, ringZ, ropeEnd))
        drawPart(ringPart, frameMatrix(ringX, ringY, ringZ, ringC))
        drawPart(grommetPart, frameMatrix(f.x, f.y, f.z, f.center))

        // card
        gl.useProgram(card.p)
        gl.uniformMatrix4fv(card.u.uVP, false, vp)
        setLighting(card.u)
        gl.uniformMatrix4fv(
            card.u.uModel,
            false,
            frameMatrix(f.x, f.y, f.z, f.center)
        )
        gl.uniform1f(card.u.uThick, CARD_T)
        gl.uniform2f(card.u.uSize, CARD_W, CARD_H)
        gl.uniform2f(card.u.uHoleC, 0, HOLE_Y)
        gl.uniform2f(card.u.uHoleS, HOLE_R, 0)
        gl.uniform1f(card.u.uGloss, params.gloss)
        // Natural: a card facing the light shows its artwork at its original brightness
        const I = params.lightIntensity
        gl.uniform1i(card.u.uTone, params.cardTone === "Filmic" ? 1 : 0)
        gl.uniform1f(
            card.u.uNatGain,
            1 / (0.3 * (0.6 + 0.4 * I) + 0.95 * 0.55 * I)
        )
        gl.uniform3fv(card.u.uEdge, parseColor(params.edgeColor))
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, frontTex)
        gl.uniform1i(card.u.uFront, 0)
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, backTex)
        gl.uniform1i(card.u.uBack, 1)
        gl.activeTexture(gl.TEXTURE2)
        gl.bindTexture(gl.TEXTURE_2D, videoTex.bg)
        gl.uniform1i(card.u.uBgVid, 2)
        gl.activeTexture(gl.TEXTURE3)
        gl.bindTexture(gl.TEXTURE_2D, videoTex.photo)
        gl.uniform1i(card.u.uPhotoVid, 3)
        gl.uniform1i(card.u.uRelief, 5)
        gl.uniform1i(card.u.uReliefOn, reliefOn ? 1 : 0)
        gl.activeTexture(gl.TEXTURE5)
        gl.bindTexture(gl.TEXTURE_2D, reliefTex)
        gl.activeTexture(gl.TEXTURE0)
        gl.uniform1i(card.u.uBgVidOn, cardVideo.bg ? 1 : 0)
        gl.uniform1i(card.u.uPhotoVidOn, cardVideo.photo ? 1 : 0)
        gl.uniform1i(card.u.uPhotoMono, cardVideo.mono ? 1 : 0)
        gl.uniform4fv(card.u.uBgMap, coverMap(videos.bg, TEX_W, TEX_H))
        gl.uniform4fv(
            card.u.uPhotoMap,
            coverMap(videos.photo, PHOTO_RECT[2], PHOTO_RECT[3])
        )
        gl.uniform4fv(card.u.uPhotoRect, PHOTO_RECT)
        gl.uniform1f(card.u.uPhotoR, PHOTO_RADIUS)
        gl.uniform2f(card.u.uTexSize, TEX_W, TEX_H)
        gl.bindVertexArray(faceVAO)
        gl.uniform1i(card.u.uMode, 0)
        gl.uniform1f(card.u.uZ, CARD_T / 2)
        gl.drawArrays(gl.TRIANGLES, 0, faceCount)
        gl.uniform1i(card.u.uMode, 1)
        gl.uniform1f(card.u.uZ, -CARD_T / 2)
        gl.drawArrays(gl.TRIANGLES, 0, faceCount)
        gl.bindVertexArray(sideVAO)
        gl.uniform1i(card.u.uMode, 2)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, cm.sideCount)
        gl.bindVertexArray(null)
    }

    function frame(now: number) {
        raf = 0
        if (destroyed) return
        const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60
        last = now
        acc += dt
        let steps = 0
        const idle = params.idleMotion ? 1 : 0
        while (acc >= STEP && steps < 10) {
            sim.step(STEP, gravityValue(), dampingValue(), idle)
            acc -= STEP
            steps++
        }
        render()
        if (!firstFrameDone) {
            firstFrameDone = true
            opts.onFirstFrame?.()
        }
        const e = sim.energy()
        still =
            e < 0.00004 && !sim.dragging && !params.idleMotion ? still + dt : 0
        if (visible && (still < 1.2 || playing()))
            raf = requestAnimationFrame(frame)
        else last = 0
    }

    function wake() {
        if (destroyed) return
        if (!opts.live) {
            render()
            return
        }
        still = 0
        if (!raf && visible) {
            last = 0
            raf = requestAnimationFrame(frame)
        }
    }

    await phase()
    layout()

    let designToken = 0
    async function setDesignInternal(p: LanyardProps) {
        lastDesign = p
        const wantBgVideo = p.background === "Video" && !!p.backgroundVideo
        const wantPhotoVideo =
            p.showPhoto && p.photoSource === "Video" && !!p.photoVideo
        setVideo("bg", wantBgVideo ? p.backgroundVideo! : null)
        setVideo("photo", wantPhotoVideo ? p.photoVideo! : null)
        const bgVideo = wantBgVideo && !videos.bg?.failed
        const photoVideo = wantPhotoVideo && !videos.photo?.failed
        const token = ++designToken
        const label = fontString(
            p.labelFont,
            30,
            "ui-monospace, monospace",
            500
        )
        const name = fontString(p.nameFont, 100, "Inter, sans-serif", 600)
        reliefOn = false
        try {
            await Promise.all([
                document.fonts.load(label),
                document.fonts.load(name),
            ])
        } catch {}
        const [photo, bg, logo] = await Promise.all([
            p.showPhoto && !photoVideo
                ? loadImage(p.photo?.src || DEFAULT_PHOTO)
                : Promise.resolve(null),
            p.background === "Image"
                ? loadImage(
                      optimized(
                          p.backgroundImage?.src,
                          textureScale() > 1 ? 1080 : 750
                      )
                  )
                : Promise.resolve(null),
            loadImage(p.logo?.src),
        ])
        if (token !== designToken || destroyed) return
        const paint = async (assets: Assets) => {
            const S = textureScale()
            const make = () => {
                const c = document.createElement("canvas")
                c.width = Math.round(TEX_W * S)
                c.height = Math.round(TEX_H * S)
                const ctx = c.getContext("2d")!
                ctx.scale(S, S)
                ctx.imageSmoothingQuality = "high"
                return { c, ctx }
            }
            const front = make()
            drawFront(front.ctx, p, assets)
            await phase()
            if (token !== designToken || destroyed) return
            upload(frontTex, front.c)
            await phase()
            if (token !== designToken || destroyed) return
            const back = make()
            drawBack(back.ctx, p, assets)
            await phase()
            if (token !== designToken || destroyed) return
            upload(backTex, back.c)
        }
        try {
            await paint({ photo, bg, logo, bgVideo, photoVideo })
        } catch {
            // cross-origin image → draw without images
            await paint({ photo: null, bg: null, logo: null, bgVideo, photoVideo })
        }
        if (token !== designToken || destroyed) return
        cardVideo.bg = bgVideo
        cardVideo.photo = photoVideo
        cardVideo.mono = p.photoStyle === "Mono"
        await phase()
        if (token !== designToken || destroyed) return
        const s = await drawStrap(p, () => token !== designToken || destroyed)
        if (!s || token !== designToken || destroyed) return
        await phase()
        if (token !== designToken || destroyed) return
        upload(strapTex, s.color)
        await phase()
        if (token !== designToken || destroyed) return
        upload(strapHeightTex, s.height)
        strapTile = (s.tile / STRAP_TEX_W) * STRAP_W
        strapTexel = [1 / STRAP_TEX_W, 1 / s.tile]
        await phase()
        if (token !== designToken || destroyed) return
        wake()
        // Reduced motion renders a single static frame (no loop): report it as the
        // first frame so the 2D fallback strap retires once the static badge shows.
        if (!opts.live && !firstFrameDone) {
            firstFrameDone = true
            opts.onFirstFrame?.()
        }

        // surface relief last, so it never delays the card: if the map is missing
        // the card simply stays flat
        const small = textureScale() === 1
        const height = await loadImage(
            optimized(p.backgroundHeight?.src, small ? 640 : 750)
        )
        if (!height || token !== designToken || destroyed) return
        await phase()
        if (token !== designToken || destroyed) return
        const relief = drawRelief(height, p, { photo, bg, logo }, small ? 0.5 : 1)
        await phase()
        if (token !== designToken || destroyed) return
        upload(reliefTex, relief)
        reliefOn = true
        wake()
    }

    return {
        setParams(p) {
            const layoutChanged =
                p.cardSize !== params.cardSize ||
                p.cardPosition !== params.cardPosition ||
                p.anchorX !== params.anchorX
            params = { ...params, ...p }
            if (layoutChanged) layout()
            else updatePullLimit()
            if (!opts.live && layoutChanged) settle(4)
            wake()
        },
        setDesign(p) {
            setDesignInternal(p)
        },
        destroy() {
            destroyed = true
            if (raf) cancelAnimationFrame(raf)
            for (const v of [videos.bg, videos.photo]) if (v) disposeVideo(v)
            videos.bg = videos.photo = null
            ro.disconnect()
            io.disconnect()
            document.removeEventListener("visibilitychange", onVisibility)
            window.removeEventListener("resize", onZoom)
            window.visualViewport?.removeEventListener("resize", onZoom)
            window.clearInterval(zoomTimer)
            window.removeEventListener("pointerdown", onDown, true)
            window.removeEventListener("pointermove", onHover)
            window.removeEventListener("touchstart", onTouchStart, true)
            window.removeEventListener("pointermove", onMove)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            if (sim.dragging) bodyStyle.userSelect = prevUserSelect
            if (hoverCursor || sim.dragging) rootStyle.cursor = ""
            const lose = gl.getExtension("WEBGL_lose_context")
            lose?.loseContext()
        },
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A physically simulated, realistically lit conference lanyard.
 * Drag, swing and throw the badge. Every part of the card design is editable.
 */
export default function Lanyard({
    onFirstFrame,
    ...props
}: Partial<LanyardProps> & { onFirstFrame?: () => void }) {
    const p = { ...DEFAULTS, ...props } as LanyardProps
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const engineRef = useRef<Engine | null>(null)
    const [failed, setFailed] = React.useState(false)
    const reducedMotion = useReducedMotion()
    const live = !reducedMotion

    // The badge is grabbed through window-level hit testing, so the layer itself
    // lets clicks and text selection through to whatever sits underneath it.
    // Creation is async (see createEngine): if `live` flips mid-boot, the late
    // engine is destroyed instead of left running.
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        let cancelled = false
        let engine: Engine | null = null
        createEngine(canvas, { live, onFirstFrame })
            .then((e) => {
                if (cancelled) {
                    e?.destroy()
                    return
                }
                if (!e) {
                    setFailed(true)
                    return
                }
                engine = e
                engineRef.current = e
                e.setParams(p)
                e.setDesign(p)
            })
            .catch((e) => {
                console.error("[Lanyard]", e)
                if (!cancelled) setFailed(true)
            })
        return () => {
            cancelled = true
            engine?.destroy()
            engineRef.current = null
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live])

    useEffect(() => {
        engineRef.current?.setParams(p)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        p.cardSize,
        p.cardPosition,
        p.anchorX,
        p.gravity,
        p.damping,
        p.pullRange,
        p.idleMotion,
        p.dropIn,
        p.lightAngle,
        p.lightIntensity,
        p.gloss,
        p.cardTone,
        p.shadow,
        p.shadowOpacity,
        p.clipFinish,
        p.edgeColor,
    ])

    useEffect(() => {
        engineRef.current?.setDesign(p)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        p.background,
        p.backgroundColor,
        p.backgroundColor2,
        p.backgroundImage?.src,
        p.backgroundHeight?.src,
        p.backgroundVideo,
        p.imageOverlay,
        p.showPhoto,
        p.photoSource,
        p.photo?.src,
        p.photoVideo,
        p.photoStyle,
        p.name,
        p.role,
        p.tag,
        p.company,
        p.logo?.src,
        p.topRight,
        p.footer,
        p.backText,
        p.textColor,
        p.accentColor,
        p.tagTextColor,
        p.nameFont?.fontFamily,
        p.nameFont?.fontWeight,
        p.labelFont?.fontFamily,
        p.labelFont?.fontWeight,
        p.strapColor,
        p.strapText,
        p.strapTextColor,
    ])

    if (failed) return null

    return (
        <div
            style={{
                ...p.style,
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "visible",
                pointerEvents: live ? "none" : undefined,
            }}
        >
            <canvas
                ref={canvasRef}
                role="img"
                aria-label={`${p.name} — ${p.role} badge on a lanyard`}
                style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    display: "block",
                    pointerEvents: live ? "none" : undefined,
                }}
            />
        </div>
    )
}
