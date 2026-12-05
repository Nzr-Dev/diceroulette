// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  rules: {
    // With Vue 3.5 destructured props, an absent optional prop is simply undefined.
    'vue/require-default-prop': 'off',
  },
})
