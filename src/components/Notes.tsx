import { displayName, store, type Project } from '../store'

export const Notes = ({ project }: { project: Project }) => (
  <textarea
    className="notes"
    value={project.notes}
    placeholder="Write a note"
    aria-label={`Notes for ${displayName(project)}`}
    onChange={(event) => store.updateProject(project.id, { notes: event.target.value })}
  />
)
