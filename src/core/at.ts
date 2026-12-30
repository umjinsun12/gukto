import files from 'virtual:files';

/** 이 코드가 온 곳의 맨 위 주소. 자료도 거기서 받는다. 첫 화면만 다른 주소에 둔 때에도 자료는 코드와 같은 서버에서 온다 */
const here = import.meta.url, home = import.meta.env.PROD ? new URL('..', here).href : '', base = import.meta.env.BASE_URL;

/** public 아래 파일의 주소. 빌드한 판에서는 내용 해시를 붙여, 다시 온 브라우저가 바뀌지 않은 파일을 되묻지 않고 바뀐 파일만 새로 받는다. 모르는 주소와 blob: 은 그대로 둔다 */
export function at(url: string) {
  if (!home || !url.startsWith(base)) return url;
  const path = url.slice(base.length), v = files[path];
  return `${home}${path}${v ? `?v=${v}` : ''}`;
}
/** 자료를 받는 fetch. 머리글을 더하지 않는다. 더하면 다른 주소에서 받을 때 브라우저가 먼저 묻는 요청(CORS preflight)이 하나씩 는다 */
export const getFile = (url: string) => fetch(at(url));
