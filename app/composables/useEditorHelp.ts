/** Interruptor «Mostrar toda la ayuda» del editor. Se recuerda en este navegador (si falla el almacenamiento, se inicia desactivado). */
export function useEditorHelp() {
  const show = useState('editor-help', () => false)
  onMounted(() => {
    try {
      show.value = localStorage.getItem('dr-editor-help') === '1'
    } catch {
      /* sin almacenamiento */
    }
  })
  watch(show, (value) => {
    try {
      localStorage.setItem('dr-editor-help', value ? '1' : '0')
    } catch {
      /* sin almacenamiento */
    }
  })
  return show
}
