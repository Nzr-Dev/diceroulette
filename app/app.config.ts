/**
 * Colores con un significado fijo (y siempre con un icono al lado, para personas con daltonismo):
 *   verde  = éxito, crítico          rojo    = error, pifia
 *   amarillo = aviso, empate          azul   = información, selección, foco
 * El color principal es neutro: elementos blancos en el tema oscuro, negros en el claro.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'neutral',
      neutral: 'zinc',
      success: 'green',
      error: 'red',
      warning: 'yellow',
      info: 'blue',
    },
  },
})
