export function EditorMediaPanel() {
  return (
    <section
      aria-labelledby="editor-media-panel-title"
      className="flex h-full flex-col gap-3 p-4"
    >
      <h2 id="editor-media-panel-title" className="text-sm font-semibold text-neutral-900">
        Media
      </h2>
      <p className="text-sm text-neutral-600">
        Manage website media here. Items in this panel are not inserted into page content.
      </p>
    </section>
  );
}
