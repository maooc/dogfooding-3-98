import { useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { NoteOutlineItem } from '../../../shared/types'

export default function Outline() {
  const { state, getCurrentNote } = useApp()
  const currentNote = getCurrentNote()

  const outlineItems = useMemo((): NoteOutlineItem[] => {
    if (!currentNote || currentNote.type !== 'file' || !currentNote.content) return []

    const items: NoteOutlineItem[] = []
    const headingRegex = /^(#{1,6})\s+(.+)$/gm
    let match: RegExpExecArray | null

    while ((match = headingRegex.exec(currentNote.content)) !== null) {
      const level = match[1].length
      const text = match[2].trim()
      items.push({
        id: `heading-${items.length}`,
        text,
        level
      })
    }

    return items
  }, [currentNote?.content])

  if (!state.outlineVisible) return null

  if (!currentNote) {
    return (
      <div className="outline">
        <div className="outline-header">Outline</div>
        <div className="outline-empty">Select a note to see outline</div>
      </div>
    )
  }

  return (
    <div className="outline">
      <div className="outline-header">Outline</div>
      <div className="outline-content">
        {outlineItems.length === 0 ? (
          <div className="outline-empty">No headings in this note</div>
        ) : (
          outlineItems.map((item) => (
            <div
              key={item.id}
              className="outline-item"
              style={{ paddingLeft: `${(item.level - 1) * 12}px` }}
            >
              <span className="outline-bullet">H{item.level}</span>
              <span className="outline-text">{item.text}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}