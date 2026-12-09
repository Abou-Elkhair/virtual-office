import type { AppState, Department, Lead, Person, Project, Task } from './types'
import { addDaysISO, todayISO, uid } from './util'

const now = () => new Date().toISOString()

export const DEMO_COLORS = ['#7c3aed', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#64748b', '#ec4899', '#14b8a6']

function dept(name: string, color: string): Department {
  return { id: uid('dept'), name, color, isDemo: true }
}

export function makeSeed(viewMode: '3d' | '2d' = '3d'): AppState {
  const dMgmt = dept('إدارة', '#7c3aed')
  const dOps = dept('تشغيل', '#0ea5e9')
  const dProd = dept('إنتاج وتنفيذ', '#f59e0b')
  const dSales = dept('تسويق ومبيعات', '#10b981')
  const dSupport = dept('خدمة عملاء', '#ef4444')
  const departments = [dMgmt, dOps, dProd, dSales, dSupport]

  const project: Project = { id: uid('prj'), name: 'مشروع تجريبي', isDemo: true }

  const owner: Person = {
    id: uid('p'),
    name: 'المالك (تجريبي)',
    title: 'مالك المشروع',
    departmentIds: [dMgmt.id],
    responsibilities: ['إدارة الأولويات', 'اعتماد المخرجات النهائية', 'متابعة أهداف المقر'],
    deliverables: [{ what: 'اعتماد المخرجات النهائية', to: 'كل الأقسام' }],
    kind: 'employee',
    role: 'owner',
    availability: 'available',
    color: '#7c3aed',
    email: '',
    notes: '',
    isDemo: true,
    updatedAt: now(),
  }

  const ops: Person = {
    id: uid('p'),
    name: 'مسؤول التشغيل (تجريبي)',
    title: 'مسؤول التشغيل',
    departmentIds: [dOps.id],
    responsibilities: ['متابعة المهام اليومية', 'تحديث لوحة المهام', 'تنسيق التسليم بين الأقسام'],
    deliverables: [{ what: 'ملخص حالة أسبوعي', to: 'إدارة' }],
    kind: 'employee',
    role: 'member',
    availability: 'busy',
    color: '#0ea5e9',
    email: '',
    notes: '',
    isDemo: true,
    updatedAt: now(),
  }

  const prod: Person = {
    id: uid('p'),
    name: 'مسؤول الإنتاج (تجريبي)',
    title: 'مسؤول الإنتاج والتنفيذ',
    departmentIds: [dProd.id],
    responsibilities: ['تنفيذ المخرجات', 'مراجعة الجودة قبل التسليم', 'تجهيز نسخ العرض'],
    deliverables: [{ what: 'نسخة قابلة للتجربة', to: 'إدارة' }],
    kind: 'employee',
    role: 'member',
    availability: 'available',
    color: '#f59e0b',
    email: '',
    notes: '',
    isDemo: true,
    updatedAt: now(),
  }

  const sales: Person = {
    id: uid('p'),
    name: 'مسؤول التسويق والمبيعات (تجريبي)',
    title: 'مسؤول التسويق والمبيعات',
    departmentIds: [dSales.id],
    responsibilities: ['متابعة العملاء المحتملين', 'تجهيز العروض'],
    deliverables: [{ what: 'قائمة عملاء محتملين محدّثة', to: 'إدارة' }],
    kind: 'employee',
    role: 'member',
    availability: 'available',
    color: '#10b981',
    email: '',
    notes: '',
    isDemo: true,
    updatedAt: now(),
  }

  const support: Person = {
    id: uid('p'),
    name: 'مسؤول خدمة العملاء (تجريبي)',
    title: 'مسؤول خدمة العملاء',
    departmentIds: [dSupport.id],
    responsibilities: ['الرد على التذاكر', 'تصنيف الملاحظات وإبلاغ الإنتاج'],
    deliverables: [{ what: 'سجل ردود وتصنيف للتذاكر', to: 'إنتاج وتنفيذ' }],
    kind: 'employee',
    role: 'member',
    availability: 'away',
    color: '#ef4444',
    email: '',
    notes: '',
    isDemo: true,
    updatedAt: now(),
  }

  const persona: Person = {
    id: uid('p'),
    name: 'شخصية عرض (تجريبي)',
    title: 'شخصية افتراضية للعرض',
    departmentIds: [dSales.id],
    responsibilities: ['للتوضيح البصري فقط: بتمثل دورًا مش حساب حقيقي'],
    deliverables: [],
    kind: 'persona',
    role: 'member',
    availability: 'available',
    color: '#64748b',
    email: '',
    notes: 'شخصية للعرض. مش بتمتلك حساب ولا بتنفّذ أي شغل.',
    isDemo: true,
    updatedAt: now(),
  }

  const people = [owner, ops, prod, sales, support, persona]

  const tasks: Task[] = [
    {
      id: uid('t'),
      title: 'تجهيز نسخة العرض للعميل',
      projectId: project.id,
      assigneeId: prod.id,
      departmentId: dProd.id,
      dueDate: addDaysISO(-1),
      status: 'in_progress',
      requiredOutput: 'نسخة قابلة للتجربة على رابط معاينة',
      needsOwnerDecision: false,
      handoffs: [],
      updates: [{ at: now(), text: 'المهمة اتفتحت كتجريبية', byPersonId: owner.id }],
      isDemo: true,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: uid('t'),
      title: 'مراجعة مخرجات التصميم',
      projectId: project.id,
      assigneeId: owner.id,
      departmentId: dMgmt.id,
      dueDate: todayISO(),
      status: 'in_review',
      requiredOutput: 'ملاحظات مراجعة موثّقة',
      needsOwnerDecision: true,
      handoffs: [
        {
          id: uid('h'),
          at: now(),
          fromPersonId: prod.id,
          fromDepartmentId: dProd.id,
          toPersonId: owner.id,
          toDepartmentId: dMgmt.id,
          delivered: 'ملف التصميم v2 جاهز للمراجعة',
          nextStep: 'اعتماد المالك قبل التسليم للعميل',
        },
      ],
      updates: [{ at: now(), text: 'اتحوّلت للمراجعة عند المالك', byPersonId: prod.id }],
      isDemo: true,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: uid('t'),
      title: 'قائمة عملاء محتملين للربع القادم',
      projectId: project.id,
      assigneeId: sales.id,
      departmentId: dSales.id,
      dueDate: addDaysISO(3),
      status: 'new',
      requiredOutput: 'قائمة ١٠ جهات مع جهة الاتصال',
      needsOwnerDecision: false,
      handoffs: [],
      updates: [],
      isDemo: true,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: uid('t'),
      title: 'الرد على تذاكر الدعم المفتوحة',
      projectId: project.id,
      assigneeId: support.id,
      departmentId: dSupport.id,
      dueDate: todayISO(),
      status: 'in_progress',
      requiredOutput: 'سجل ردود وتصنيف للتذاكر',
      needsOwnerDecision: false,
      handoffs: [],
      updates: [],
      isDemo: true,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: uid('t'),
      title: 'تحديث لوحة المهام الأسبوعية',
      projectId: project.id,
      assigneeId: ops.id,
      departmentId: dOps.id,
      dueDate: addDaysISO(-3),
      status: 'done',
      requiredOutput: 'لوحة محدّثة بالأرقام',
      needsOwnerDecision: false,
      handoffs: [],
      updates: [{ at: now(), text: 'اكتملت المهمة', byPersonId: ops.id }],
      isDemo: true,
      createdAt: now(),
      updatedAt: now(),
    },
  ]

  const leads: Lead[] = [
    {
      id: uid('l'),
      name: 'جهة تجريبية أ',
      company: 'شركة تجريبية',
      stage: 'contacted',
      lastContact: addDaysISO(-4),
      nextAction: 'متابعة العرض',
      nextActionDate: addDaysISO(1),
      isDemo: true,
    },
    {
      id: uid('l'),
      name: 'جهة تجريبية ب',
      company: 'مؤسسة تجريبية',
      stage: 'proposal',
      lastContact: addDaysISO(-2),
      nextAction: 'انتظار رد على عرض السعر',
      nextActionDate: addDaysISO(-1),
      isDemo: true,
    },
  ]

  return {
    version: 1,
    profile: {
      companyName: 'شركة برمجة (اسم تجريبي)',
      field: 'شركة برمجة — تطوير منتجات ويب وتطبيقات',
      usersMode: 'team',
      goals: ['delivery', 'team', 'sales'],
      language: 'ar',
      primaryColor: '#4f46e5',
      accentColor: '#0ea5e9',
      logoText: 'مقر',
    },
    departments,
    people,
    projects: [project],
    tasks,
    leads,
    viewAs: { role: 'owner' },
    viewMode,
  }
}
