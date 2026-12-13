import { useSearchParams } from 'react-router-dom';

/** Drawer state kept in the URL (?open=id) so links from search and other screens open the right record. */
export function useOpenParam(key = 'open'): [string | null, (id: string | null) => void] {
  const [sp, setSp] = useSearchParams();
  const v = sp.get(key);
  const set = (id: string | null) => {
    const n = new URLSearchParams(sp);
    if (id) n.set(key, id);
    else n.delete(key);
    setSp(n, { replace: true });
  };
  return [v, set];
}
