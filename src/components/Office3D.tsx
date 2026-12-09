import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { AppState, Department, Person, Task } from '../types'
import { FIXED, FLOOR, zoneFor } from '../layout'

export interface FocusTarget {
  key: string
  x: number
  z: number
  distance?: number
}

interface Props {
  state: AppState
  selectedDepartmentId: string | null
  focus: FocusTarget | null
  onSelectPerson: (id: string) => void
  onSelectDepartment: (id: string) => void
  onOpenTasks: () => void
  labels: {
    reception: string
    meeting: string
    board: string
    tasks: string
  }
}

const AVAIL_COLORS: Record<string, string> = {
  available: '#22c55e',
  busy: '#f59e0b',
  away: '#94a3b8',
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function makeLabel(
  text: string,
  opts: { bg?: string; fg?: string; fontSize?: number; sub?: string; subColor?: string } = {},
): THREE.Sprite {
  const fontSize = opts.fontSize ?? 46
  const lines = text.split('\n')
  const padX = 30
  const padY = 18
  const canvas = document.createElement('canvas')
  const measure = canvas.getContext('2d')!
  const font = `700 ${fontSize}px system-ui, "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif`
  const subFont = `500 ${Math.round(fontSize * 0.62)}px system-ui, "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif`
  measure.font = font
  const widths = lines.map((l) => measure.measureText(l).width)
  if (opts.sub) {
    measure.font = subFont
    widths.push(measure.measureText(opts.sub).width)
  }
  const w = Math.ceil(Math.max(...widths, 40)) + padX * 2
  const lineH = fontSize * 1.22
  const h = Math.ceil(lineH * lines.length + (opts.sub ? fontSize * 0.95 : 0) + padY * 2)
  const dpr = 2
  canvas.width = w * dpr
  canvas.height = h * dpr
  const ctx = canvas.getContext('2d')!
  ctx.scale(dpr, dpr)
  ctx.fillStyle = opts.bg ?? 'rgba(255,255,255,0.94)'
  roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 14)
  ctx.fill()
  ctx.strokeStyle = 'rgba(15,23,42,0.10)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = 'rtl'
  ctx.fillStyle = opts.fg ?? '#0f172a'
  ctx.font = font
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, padY + lineH * (i + 0.5))
  })
  if (opts.sub) {
    ctx.font = subFont
    ctx.fillStyle = opts.subColor ?? '#64748b'
    ctx.fillText(opts.sub, w / 2, padY + lineH * lines.length + fontSize * 0.4)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  const sprite = new THREE.Sprite(mat)
  const scale = 0.0088
  sprite.scale.set(w * scale, h * scale, 1)
  return sprite
}

function makeBoardTexture(state: AppState, boardTitle: string, taskWord: string): THREE.CanvasTexture {
  const w = 1024
  const h = 420
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(1, '#f1f5f9')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(15,23,42,0.12)'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, w - 4, h - 4)
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#0f172a'
  ctx.font = '700 44px system-ui, Tahoma, sans-serif'
  ctx.fillText(boardTitle, w - 36, 64)

  const columns: Array<{ key: Task['status']; label: string; color: string }> = [
    { key: 'new', label: 'جديدة', color: '#6366f1' },
    { key: 'in_progress', label: 'قيد التنفيذ', color: '#0ea5e9' },
    { key: 'in_review', label: 'بانتظار المراجعة', color: '#f59e0b' },
    { key: 'done', label: 'مكتملة', color: '#10b981' },
  ]
  const today = new Date().toISOString().slice(0, 10)
  const colW = (w - 72) / columns.length
  columns.forEach((col, i) => {
    const count = state.tasks.filter((t) => t.status === col.key).length
    const x = w - 36 - colW * (i + 1) + 12
    const y = 92
    ctx.fillStyle = 'rgba(15,23,42,0.04)'
    roundRect(ctx, x, y, colW - 16, 150, 16)
    ctx.fill()
    ctx.fillStyle = col.color
    roundRect(ctx, x + colW - 60, y + 14, 34, 8, 4)
    ctx.fill()
    ctx.textAlign = 'right'
    ctx.fillStyle = '#475569'
    ctx.font = '600 26px system-ui, Tahoma, sans-serif'
    ctx.fillText(col.label, x + colW - 34, y + 56)
    ctx.fillStyle = '#0f172a'
    ctx.font = '700 58px system-ui, Tahoma, sans-serif'
    ctx.fillText(String(count), x + colW - 34, y + 122)
  })

  const overdue = state.tasks.filter((t) => t.status !== 'done' && t.dueDate < today)
  ctx.textAlign = 'right'
  ctx.fillStyle = overdue.length ? '#b91c1c' : '#0f766e'
  ctx.font = '600 28px system-ui, Tahoma, sans-serif'
  const overdueLabel = overdue.length
    ? `متأخر: ${overdue.length} — ${overdue.slice(0, 2).map((t) => t.title).join(' · ')}`
    : 'مفيش مهام متأخرة'
  ctx.fillText(overdueLabel, w - 36, h - 62, w - 72)

  const waiting = state.tasks.filter((t) => t.needsOwnerDecision && t.status !== 'done').length
  ctx.fillStyle = '#334155'
  ctx.font = '500 24px system-ui, Tahoma, sans-serif'
  ctx.fillText(
    `${state.tasks.length} ${taskWord} · ${waiting} بانتظار قرار المالك`,
    w - 36,
    h - 24,
    w - 72,
  )

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const mat = (mesh as THREE.Mesh).material
    if (mat) {
      const mats = Array.isArray(mat) ? mat : [mat]
      mats.forEach((m) => {
        const anyMat = m as THREE.MeshStandardMaterial & { map?: THREE.Texture | null }
        if (anyMat.map) anyMat.map.dispose()
        m.dispose()
      })
    }
  })
}

function buildWorld(state: AppState, selectedDepartmentId: string | null, labels: Props['labels']): THREE.Group {
  const world = new THREE.Group()
  const depts = state.departments
  const zones = new Map<string, { x: number; z: number; w: number; d: number }>()
  depts.forEach((d, i) => zones.set(d.id, zoneFor(i, depts.length)))

  // floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR.w, FLOOR.d),
    new THREE.MeshStandardMaterial({ color: '#e8e6e1', roughness: 0.95 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = false
  world.add(floor)

  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 4.6),
    new THREE.MeshStandardMaterial({ color: '#d6d3cb', roughness: 1 }),
  )
  mat.rotation.x = -Math.PI / 2
  mat.position.set(0, 0.01, 6)
  world.add(mat)

  // walls
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9, side: THREE.DoubleSide })
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat)
    m.position.set(x, y, z)
    world.add(m)
    return m
  }
  wall(FLOOR.w, FLOOR.wall, 0.24, 0, FLOOR.wall / 2, -FLOOR.d / 2)
  wall(0.24, FLOOR.wall, FLOOR.d, -FLOOR.w / 2, FLOOR.wall / 2, 0)
  wall(0.24, FLOOR.wall, FLOOR.d, FLOOR.w / 2, FLOOR.wall / 2, 0)
  wall(FLOOR.w, 0.5, 0.24, 0, 0.25, FLOOR.d / 2)

  // reception
  const rec = FIXED.reception
  const recCounter = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.05, 0.7),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 }),
  )
  recCounter.position.set(rec.x, 0.52, rec.z + 1.4)
  world.add(recCounter)
  const recTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.08, 0.86),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5 }),
  )
  recTop.position.set(rec.x, 1.08, rec.z + 1.4)
  world.add(recTop)
  const recLabel = makeLabel(labels.reception, { bg: 'rgba(255,255,255,0.95)', fontSize: 40 })
  recLabel.position.set(rec.x, 2.1, rec.z + 1.2)
  world.add(recLabel)

  // meeting room
  const meet = FIXED.meeting
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(meet.w, 2.1, 0.1),
    new THREE.MeshStandardMaterial({
      color: '#93c5fd',
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      metalness: 0.1,
    }),
  )
  glass.position.set(meet.x, 1.05, meet.z - meet.d / 2 + 0.4)
  world.add(glass)
  const glassSide = glass.clone()
  glassSide.geometry = new THREE.BoxGeometry(0.1, 2.1, meet.d)
  glassSide.position.set(meet.x - meet.w / 2 + 0.4, 1.05, meet.z)
  world.add(glassSide)

  const table = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.12, 1.6),
    new THREE.MeshStandardMaterial({ color: '#b08968', roughness: 0.6 }),
  )
  table.position.set(meet.x, 0.74, meet.z)
  world.add(table)
  const tableLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: '#7f5539', roughness: 0.7 }),
  )
  tableLeg.position.set(meet.x, 0.36, meet.z)
  world.add(tableLeg)
  const chairMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 })
  const chairPositions = [
    [-1, -1.1],
    [1, -1.1],
    [-1, 1.1],
    [1, 1.1],
  ]
  chairPositions.forEach(([dx, dz]) => {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), chairMat)
    chair.position.set(meet.x + dx, 0.28, meet.z + dz)
    world.add(chair)
  })
  const meetLabel = makeLabel(labels.meeting, { fontSize: 40 })
  meetLabel.position.set(meet.x, 2.5, meet.z - meet.d / 2 + 0.5)
  world.add(meetLabel)

  // task board on the back wall
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(FIXED.board.w, FIXED.board.h),
    new THREE.MeshBasicMaterial({ map: makeBoardTexture(state, labels.board, labels.tasks) }),
  )
  board.position.set(FIXED.board.x, FIXED.board.y, FIXED.board.z + 0.13)
  board.userData.board = true
  world.add(board)
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(FIXED.board.w + 0.3, FIXED.board.h + 0.3, 0.08),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 }),
  )
  boardFrame.position.set(FIXED.board.x, FIXED.board.y, FIXED.board.z)
  world.add(boardFrame)

  // departments
  depts.forEach((dept: Department, index: number) => {
    const zone = zones.get(dept.id)!
    const selected = dept.id === selectedDepartmentId
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(zone.w, zone.d),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(dept.color),
        transparent: true,
        opacity: selected ? 0.34 : 0.16,
        roughness: 1,
      }),
    )
    patch.rotation.x = -Math.PI / 2
    patch.position.set(zone.x, 0.02 + index * 0.0008, zone.z)
    patch.userData.departmentId = dept.id
    world.add(patch)

    const borderGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-zone.w / 2, 0, -zone.d / 2),
      new THREE.Vector3(zone.w / 2, 0, -zone.d / 2),
      new THREE.Vector3(zone.w / 2, 0, zone.d / 2),
      new THREE.Vector3(-zone.w / 2, 0, zone.d / 2),
      new THREE.Vector3(-zone.w / 2, 0, -zone.d / 2),
    ])
    const border = new THREE.Line(
      borderGeo,
      new THREE.LineBasicMaterial({ color: new THREE.Color(dept.color), transparent: true, opacity: 0.55 }),
    )
    border.position.set(zone.x, 0.04, zone.z)
    world.add(border)

    const partition = new THREE.Mesh(
      new THREE.BoxGeometry(zone.w * 0.92, 1.5, 0.12),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(dept.color),
        transparent: true,
        opacity: selected ? 0.5 : 0.28,
        roughness: 0.8,
      }),
    )
    partition.position.set(zone.x, 0.75, zone.z - zone.d / 2 + 0.1)
    partition.userData.departmentId = dept.id
    world.add(partition)

    const deptTasks = state.tasks.filter((t) => t.departmentId === dept.id && t.status !== 'done')
    const sign = makeLabel(dept.name, {
      fontSize: 42,
      sub: `${deptTasks.length} ${labels.tasks}`,
      subColor: dept.color,
    })
    sign.position.set(zone.x, 2.25, zone.z - zone.d / 2 + 0.2)
    sign.userData.departmentId = dept.id
    world.add(sign)

    // people in this zone
    const members = state.people.filter((p) => p.departmentIds.includes(dept.id))
    const spacing = Math.min(1.9, (zone.w - 1.2) / Math.max(1, members.length))
    const startX = zone.x - (spacing * (members.length - 1)) / 2
    members.forEach((person, i) => {
      const px = startX + spacing * i
      const pz = zone.z + zone.d * 0.22
      const avatar = makeAvatar(person)
      avatar.position.set(px, 0, pz)
      avatar.rotation.y = Math.PI + (i % 2 === 0 ? 0.12 : -0.12)
      avatar.userData.personId = person.id
      world.add(avatar)

      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.06, 0.55),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 }),
      )
      desk.position.set(px, 0.7, pz - 0.62)
      world.add(desk)
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.7, 0.08),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.8 }),
      )
      leg.position.set(px, 0.35, pz - 0.62)
      world.add(leg)
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.34, 0.04),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }),
      )
      screen.position.set(px, 0.92, pz - 0.72)
      world.add(screen)

      const name = makeLabel(person.name, { fontSize: 30, bg: 'rgba(255,255,255,0.92)' })
      name.position.set(px, 1.7, pz)
      name.userData.personId = person.id
      world.add(name)
    })
  })

  return world
}

function makeAvatar(person: Person): THREE.Group {
  const group = new THREE.Group()
  const color = new THREE.Color(person.color || '#475569')
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.29, 0.62, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.65 }),
  )
  body.position.y = 0.86
  const legs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.19, 0.56, 10),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 }),
  )
  legs.position.y = 0.28
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#f2cdb0', roughness: 0.85 }),
  )
  head.position.y = 1.36
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.44, 24),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(AVAIL_COLORS[person.availability] ?? '#94a3b8'),
      side: THREE.DoubleSide,
    }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.03
  const personaHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.56, 24),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#cbd5e1'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    }),
  )
  personaHalo.rotation.x = -Math.PI / 2
  personaHalo.position.y = 0.025
  group.add(legs, body, head, ring)
  if (person.kind === 'persona') group.add(personaHalo)
  group.traverse((o) => {
    o.userData.personId = person.id
  })
  return group
}

export default function Office3D({
  state,
  selectedDepartmentId,
  focus,
  onSelectPerson,
  onSelectDepartment,
  onOpenTasks,
  labels,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const worldRef = useRef<THREE.Group | null>(null)
  const tweenRef = useRef<{ camTo: THREE.Vector3; targetTo: THREE.Vector3 } | null>(null)
  const handlers = useRef({ onSelectPerson, onSelectDepartment, onOpenTasks })
  const labelsRef = useRef(labels)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  handlers.current = { onSelectPerson, onSelectDepartment, onOpenTasks }
  labelsRef.current = labels

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch (err) {
      console.warn('WebGL unavailable', err)
      setFailed(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#eef2f7')
    scene.fog = new THREE.Fog('#eef2f7', 40, 62)

    const camera = new THREE.PerspectiveCamera(46, (mount.clientWidth || 800) / (mount.clientHeight || 500), 0.1, 220)
    camera.position.set(0, 13, 15.5)
    camera.lookAt(0, 0, -1)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0, -1)
    controls.enableDamping = true
    controls.dampingFactor = 0.09
    controls.minDistance = 9
    controls.maxDistance = 36
    controls.maxPolarAngle = Math.PI * 0.47
    controls.minPolarAngle = Math.PI * 0.1
    controls.enablePan = false
    controls.rotateSpeed = 0.55
    controls.zoomSpeed = 0.85
    controls.update()

    const hemi = new THREE.HemisphereLight(0xffffff, 0xdbe3ec, 1.05)
    scene.add(hemi)
    const dir = new THREE.DirectionalLight(0xffffff, 1.1)
    dir.position.set(14, 20, 12)
    scene.add(dir)
    const fill = new THREE.DirectionalLight(0xffffff, 0.35)
    fill.position.set(-12, 10, -14)
    scene.add(fill)

    sceneRef.current = scene
    cameraRef.current = camera
    controlsRef.current = controls

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downX = 0
    let downY = 0

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX
      downY = e.clientY
    }
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(scene.children, true)
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object
        while (obj) {
          const data = obj.userData as { personId?: string; departmentId?: string; board?: boolean }
          if (data.personId) {
            handlers.current.onSelectPerson(data.personId)
            return
          }
          if (data.departmentId) {
            handlers.current.onSelectDepartment(data.departmentId)
            return
          }
          if (data.board) {
            handlers.current.onOpenTasks()
            return
          }
          obj = obj.parent
        }
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    const resize = () => {
      const w = mount.clientWidth || 800
      const h = mount.clientHeight || 500
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(mount)

    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const tween = tweenRef.current
      if (tween) {
        camera.position.lerp(tween.camTo, 0.12)
        controls.target.lerp(tween.targetTo, 0.12)
        if (camera.position.distanceTo(tween.camTo) < 0.05 && controls.target.distanceTo(tween.targetTo) < 0.05) {
          tweenRef.current = null
        }
      }
      controls.update()
      renderer.render(scene, camera)
    }
    tick()
    setReady(true)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      if (worldRef.current) {
        scene.remove(worldRef.current)
        disposeGroup(worldRef.current)
        worldRef.current = null
      }
      renderer.dispose()
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement)
      sceneRef.current = null
      cameraRef.current = null
      controlsRef.current = null
      setReady(false)
    }
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    if (!ready || !scene) return
    if (worldRef.current) {
      scene.remove(worldRef.current)
      disposeGroup(worldRef.current)
    }
    const world = buildWorld(state, selectedDepartmentId, labelsRef.current)
    worldRef.current = world
    scene.add(world)
  }, [ready, state, selectedDepartmentId])

  useEffect(() => {
    if (!focus) return
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return
    const distance = focus.distance ?? 1
    const camTo = new THREE.Vector3(
      focus.x,
      (focus.key === "reset" ? 13 : 8.5) * distance,
      focus.z + (focus.key === "reset" ? 16.5 : 9.5) * distance,
    )
    const targetTo = new THREE.Vector3(focus.x, 0.4, focus.z)
    tweenRef.current = { camTo, targetTo }
  }, [focus])

  if (failed) {
    return (
      <div className="office3d-fallback">
        <p>هذا المتصفح لا يدعم WebGL، فتحنا لوحة 2D.</p>
      </div>
    )
  }

  return <div className="office3d" ref={mountRef} />
}
