import TaskItem from './TaskItem'

export default function TaskList({ tasks, projectsById, today, onToggle, onOpen, splitDone = false }) {
  const open = splitDone ? tasks.filter((t) => t.status !== 'done') : tasks
  const done = splitDone ? tasks.filter((t) => t.status === 'done') : []

  const render = (items) => (
    <ul className="task-list">
      {items.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          project={projectsById.get(task.project_id)}
          today={today}
          onToggle={onToggle}
          onOpen={onOpen}
        />
      ))}
    </ul>
  )

  return (
    <>
      {open.length > 0 && render(open)}
      {done.length > 0 && (
        <>
          <h3 className="list-heading">Done</h3>
          {render(done)}
        </>
      )}
    </>
  )
}
