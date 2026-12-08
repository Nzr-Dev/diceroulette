// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  rules: {
    // Con Vue 3.5, las propiedades desestructuradas opcionales ausentes son simplemente undefined.
    'vue/require-default-prop': 'off',
  },
})
