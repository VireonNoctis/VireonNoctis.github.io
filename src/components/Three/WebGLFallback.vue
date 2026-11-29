<template>
  <svg class="three-scene-fallback" viewBox="0 0 640 640" aria-hidden="true">
    <defs>
      <radialGradient id="fallback-core">
        <stop offset="0" stop-color="#f2f2f2" stop-opacity=".14" />
        <stop offset=".62" stop-color="#aeb4bc" stop-opacity=".07" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
    </defs>
    <circle cx="320" cy="320" r="152" fill="url(#fallback-core)" />
    <circle cx="320" cy="320" r="150" fill="none" stroke="currentColor" stroke-opacity=".22" />
    <ellipse cx="320" cy="320" rx="240" ry="92" fill="none" stroke="currentColor" stroke-opacity=".38" transform="rotate(-27 320 320)" />
    <ellipse cx="320" cy="320" rx="258" ry="110" fill="none" stroke="currentColor" stroke-opacity=".18" transform="rotate(54 320 320)" />
    <ellipse cx="320" cy="320" rx="214" ry="76" fill="none" stroke="currentColor" stroke-opacity=".16" transform="rotate(82 320 320)" />
  </svg>
</template>
