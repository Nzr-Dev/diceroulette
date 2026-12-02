/** «Show all help» switch of the editor. It is remembered in this browser (storage can fail: then it starts off). */
export function useEditorHelp() {
  const show = useState('editor-help', () => false)
  onMounted(() => {
    try {
      show.value = localStorage.getItem('dr-editor-help') === '1'
    } catch {
      /* no storage */
    }
  })
  watch(show, (value) => {
    try {
      localStorage.setItem('dr-editor-help', value ? '1' : '0')
    } catch {
      /* no storage */
    }
  })
  return show
}
