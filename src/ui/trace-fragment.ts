const TRACE_FRAGMENT = /^#?(.*&)?t=/;

export function hasTraceFragment(hash: string): boolean {
  return TRACE_FRAGMENT.test(hash);
}
