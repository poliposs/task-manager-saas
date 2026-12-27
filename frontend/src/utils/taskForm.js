const EMPTY = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  due_date: '',
  project_id: '',
}

// Turn a task from the API into form values (null -> '')
export function toFormValues(task, defaults = {}) {
  if (!task) return { ...EMPTY, ...defaults }
  return {
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    due_date: task.due_date ?? '',
    project_id: task.project_id ?? '',
  }
}

// Form values are strings; the API wants trimmed text, numbers, and null for "empty"
export function toPayload(values) {
  return {
    title: values.title.trim(),
    description: values.description.trim() || null,
    status: values.status,
    priority: values.priority,
    due_date: values.due_date || null,
    project_id: values.project_id ? Number(values.project_id) : null,
  }
}
