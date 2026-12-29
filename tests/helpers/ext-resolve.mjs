// Test-only Node loader: lets plain `node` import Next.js files that use
// extensionless relative imports (e.g. '../../lib/trial'). Adds '.js' when missing.
export async function resolve(specifier, context, next) {
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[cm]?js$/.test(specifier)) {
    try { return await next(specifier + '.js', context) } catch {}
  }
  return next(specifier, context)
}
