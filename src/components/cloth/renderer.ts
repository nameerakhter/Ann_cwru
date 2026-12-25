import { CLOTH_FRAGMENT, CLOTH_VERTEX, TRACE_FRAGMENT, TRACE_VERTEX } from './shaders'

export type Color = [number, number, number]

/** One texel per answer. Row 0 holds the true condition, then `rows` rows for each noise level. */
export type Fabric = { threads: number; rows: number; levels: number; answers: Uint8Array }

export type Pose = {
  /** Left, top, width and height of the flat cloth, in CSS pixels of the canvas. */
  rect: [number, number, number, number]
  /** Center height, width, height and fold depth of the hanging cloth. */
  hang: [number, number, number, number]
  /** 1 is the hanging cloth, 0 is the flat one. */
  drape: number
  time: number
  /** Noise level, with fractions while the cloth changes from one level to the next. */
  level: number
  /** Share of the rows that are woven, 0..1. */
  woven: number
  /** Thread at the opening, and the width and center of the opening in pixels. */
  gap: { thread: number; width: number; center: number }
  /** Model row to keep bright, or -1. */
  focusRow: number
  /** Center of the waveform from the center of the opening, as a share of its width. */
  traceShift: number
  /** 0 is a straight thread, 1 is the waveform. */
  swing: number
  traceColor: Color
}

export type ClothRenderer = {
  setFabric: (fabric: Fabric) => void
  resize: (width: number, height: number, ratio: number) => void
  setWave: (wave: Float32Array) => void
  draw: (pose: Pose) => void
  /** The browser can take the graphics context away, for example when memory runs out. */
  isLost: () => boolean
}

const SEGMENTS = 72
const PICK_PIXELS = 6

/** Returns undefined when the browser has no WebGL 2 or cannot run the shaders. */
export function createClothRenderer(
  canvas: HTMLCanvasElement,
  colors: Color[],
): ClothRenderer | undefined {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl) return undefined
  const cloth = createProgram(gl, CLOTH_VERTEX, CLOTH_FRAGMENT)
  const trace = createProgram(gl, TRACE_VERTEX, TRACE_FRAGMENT)
  if (!cloth || !trace) return undefined
  const answers = createTexture(gl)
  let fabric: Fabric = { threads: 0, rows: 1, levels: 1, answers: new Uint8Array() }
  let clothShape: WebGLVertexArrayObject | null = null
  const wave = createTexture(gl)
  let samples = 0
  let traceShape: WebGLVertexArrayObject | null = null
  let view: [number, number] = [1, 1]

  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.useProgram(cloth.program)
  gl.uniform3fv(cloth.at('uColors'), colors.flat())
  gl.uniform1f(cloth.at('uSegments'), SEGMENTS)

  function drawCloth(pose: Pose) {
    if (!gl || !cloth) return
    gl.useProgram(cloth.program)
    gl.bindTexture(gl.TEXTURE_2D, answers)
    gl.uniform2f(cloth.at('uView'), ...view)
    gl.uniform4f(cloth.at('uRect'), ...pose.rect)
    gl.uniform1f(cloth.at('uDrape'), pose.drape)
    gl.uniform4f(cloth.at('uHang'), ...pose.hang)
    gl.uniform1f(cloth.at('uTime'), pose.time)
    gl.uniform3f(cloth.at('uGap'), pose.gap.thread, pose.gap.width, pose.gap.center)
    gl.uniform1f(cloth.at('uLevel'), pose.level)
    gl.uniform1f(cloth.at('uWoven'), pose.woven)
    gl.uniform1f(cloth.at('uFocusRow'), pose.focusRow)
    const picks = Math.max(2, Math.round(pose.rect[3] / fabric.rows / PICK_PIXELS))
    gl.uniform1f(cloth.at('uPicks'), picks)
    gl.bindVertexArray(clothShape)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, fabric.threads)
  }

  function drawTrace(pose: Pose) {
    if (!gl || !trace || pose.gap.width < 2 || samples === 0) return
    const [, top, , clothHeight] = pose.rect
    gl.useProgram(trace.program)
    gl.bindTexture(gl.TEXTURE_2D, wave)
    gl.uniform2f(trace.at('uView'), ...view)
    gl.uniform4f(
      trace.at('uTrace'),
      pose.gap.center + pose.traceShift * pose.gap.width,
      top - 14,
      clothHeight + 28,
      1,
    )
    gl.uniform1f(trace.at('uSamples'), samples)
    gl.uniform1f(trace.at('uSwing'), pose.swing * pose.gap.width * 0.2)
    gl.uniform1f(trace.at('uWidth'), 1.5)
    gl.uniform3f(trace.at('uColor'), ...pose.traceColor)
    gl.bindVertexArray(traceShape)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, samples * 2)
  }

  return {
    setFabric(next) {
      fabric = next
      gl.deleteVertexArray(clothShape)
      clothShape = createClothShape(gl, cloth.program, next.threads)
      const height = 1 + next.rows * next.levels
      gl.bindTexture(gl.TEXTURE_2D, answers)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R8,
        next.threads,
        height,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        next.answers,
      )
      gl.useProgram(cloth.program)
      gl.uniform2f(cloth.at('uGrid'), next.threads, next.rows)
      gl.uniform1f(cloth.at('uRows'), next.rows)
    },
    resize(width, height, ratio) {
      view = [width, height]
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      gl.viewport(0, 0, canvas.width, canvas.height)
    },
    setWave(values) {
      if (values.length !== samples) {
        samples = values.length
        gl.deleteVertexArray(traceShape)
        traceShape = createTraceShape(gl, trace.program, samples)
      }
      gl.bindTexture(gl.TEXTURE_2D, wave)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, samples, 1, 0, gl.RED, gl.FLOAT, values)
    },
    draw(pose) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      drawCloth(pose)
      drawTrace(pose)
    },
    isLost: () => gl.isContextLost(),
  }
}

function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return undefined
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return undefined
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  const locations = new Map<string, WebGLUniformLocation | null>()
  return {
    program,
    at(name: string) {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name))
      return locations.get(name) ?? null
    },
  }
}

/** One strip of quads per warp thread, so that the threads can part. */
function createClothShape(gl: WebGL2RenderingContext, program: WebGLProgram, threads: number) {
  const shape = gl.createVertexArray()
  gl.bindVertexArray(shape)
  const corners = Array.from({ length: (SEGMENTS + 1) * 2 }, (_, i) => [i % 2, Math.floor(i / 2)])
  attribute(gl, program, 'aCorner', 2, new Float32Array(corners.flat()))
  const offsets = Array.from({ length: threads }, (_, i) => [i, (i * 0.618) % 1, 0])
  const location = attribute(gl, program, 'aThread', 3, new Float32Array(offsets.flat()))
  gl.vertexAttribDivisor(location, 1)
  return shape
}

function createTraceShape(gl: WebGL2RenderingContext, program: WebGLProgram, samples: number) {
  const shape = gl.createVertexArray()
  gl.bindVertexArray(shape)
  attribute(
    gl,
    program,
    'aVertex',
    1,
    Float32Array.from({ length: samples * 2 }, (_, i) => i),
  )
  return shape
}

function attribute(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  name: string,
  size: number,
  values: Float32Array,
) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW)
  const location = gl.getAttribLocation(program, name)
  gl.enableVertexAttribArray(location)
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0)
  return location
}

function createTexture(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
    [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) {
    gl.texParameteri(gl.TEXTURE_2D, name, value)
  }
  return texture
}
