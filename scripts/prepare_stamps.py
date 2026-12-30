"""인증센터 도장: python3 scripts/prepare_stamps.py <받은 그림 폴더>
받은 그림(NN.png, 자전거행복나눔 stamp_imgNN.png)의 흰 바탕만 투명하게 바꿔 public/stamps/<센터 id>.png 로 두고, 목록 stamps.json 을 쓴다.
그림이 없는 곳은 이름과 노선만 넣은 자체 도장(svg)을 만든다. 그림은 다시 내려받지 않는다.
도장 하나를 바꿀 때는 파일을 public/stamps/ 에 넣고 stamps.json 의 file, kind, 출처만 고치면 된다."""
import html, json, sys
from pathlib import Path
from PIL import Image, ImageChops

RAW, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'public/stamps'
PAGE = 'https://www.bike.go.kr/content.do?key=2006176999884'
IMG = 'https://www.bike.go.kr/resource/bike/img/content/sub01/stamp_img%s.png'
# 노선 순서와 묶음은 인증수첩 안내, 지나는 순서와 이름은 지점_전국. 칸마다 (id, 이름, 그림 번호). 번호가 없으면 자체 도장.
# 원본 페이지는 24번에 '상주보', 25번에 '상주 상풍교'라고 적었지만 그림 속 이름은 반대라 그림을 따랐다.
# 충주탄금대(13, 18)와 상주상풍교(22, 24)는 두 노선에 같은 도장이 실려 있어 한 장만 쓴다.
ROUTES = [
  ('ara', '아라 자전거길', [('seohae', '아라서해갑문', '01'), ('hangang-gate', '아라한강갑문', '02')]),
  ('hangang', '한강종주 자전거길', [('yeouido', '여의도', '03'), ('ttukseom', '뚝섬전망콤플렉스', '04'), ('gwangnaru', '광나루자전거공원', '05'), ('chungju-dam', '충주댐', '06')]),
  ('namhangang', '남한강 자전거길', [('neungnae', '능내역', '07'), ('yangpyeong', '양평자전거쉼터', '08'), ('ipobo', '이포보', '09'), ('yeojubo', '여주보', '10'), ('gangcheonbo', '강천보', '11'), ('binaeseom', '비내섬', '12'), ('tangeumdae', '충주탄금대', '13')]),
  ('bukhangang', '북한강 자전거길', [('balgeun', '밝은광장', '14'), ('saeteo', '샛터삼거리', '15'), ('gyeonggang', '경강교', '16'), ('sinmae', '신매대교', '17')]),
  ('saejae', '새재 자전거길', [('tangeumdae', '충주탄금대', '13'), ('suanbo', '수안보온천', '19'), ('ihwaryeong', '이화령휴게소', '20'), ('buljeong', '문경불정역', '21'), ('sangpunggyo', '상주상풍교', '24')]),
  ('nakdonggang', '낙동강 자전거길', [('andong-dam', '안동댐', '23'), ('sangpunggyo', '상주상풍교', '24'), ('sangjubo', '상주보', '25'), ('nakdanbo', '낙단보', '26'), ('gumibo', '구미보', '27'), ('chilgokbo', '칠곡보', '28'), ('gangjeong', '강정고령보', '29'), ('dalseongbo', '달성보', '30'), ('hapcheon', '합천창녕보', '31'), ('changnyeong', '창녕함안보', '32'), ('yangsan', '양산물문화관', '33'), ('nakdonggang-estuary', '낙동강하굿둑', '34')]),
  ('geumgang', '금강 자전거길', [('daecheong-dam', '대청댐', '35'), ('sejongbo', '세종보', '36'), ('gongjubo', '공주보', '37'), ('baekjebo', '백제보', '38'), ('seongdang', '익산성당포구', '39'), ('geumgang-estuary', '금강하굿둑', '40')]),
  ('yeongsangang', '영산강 자전거길', [('damyang-dam', '담양댐', None), ('metasequoia', '메타세쿼이아길', None), ('damyang-bamboo', '담양대나무숲', None), ('seungchonbo', '승촌보', None), ('juksanbo', '죽산보', None), ('neureoji', '느러지전망관람대', None), ('yeongsangang-estuary', '영산강하굿둑', None)]),
  ('seomjingang', '섬진강 자전거길', [('seomjingang-dam', '섬진강댐', '55'), ('janggunmok', '장군목', '54'), ('hyangga', '향가유원지', '53'), ('hoengtanjeong', '횡탄정', '52'), ('saseongam', '사성암', '51'), ('namdo', '남도대교', '50'), ('maehwa', '매화마을', '49'), ('baealdo', '배알도수변공원', '48')]),
  ('ocheon', '오천 자전거길', [('haengchon', '행촌교차로', None), ('goegang', '괴강교', '57'), ('baengno', '백로공원', '58'), ('musimcheon', '무심천교', '59'), ('hapgang', '합강공원', '60')]),
  ('donghae-gangwon', '동해안 자전거길(강원)', [('tongil', '통일전망대', None), ('bukcheon', '북천철교', None), ('bongpo', '봉포해변', '63'), ('yeonggeumjeong', '영금정', '64'), ('dongho', '동호해변', '65'), ('jigyeong', '지경공원', '66'), ('gyeongpo', '경포해변', '67'), ('jeongdongjin', '정동진', '68'), ('mangsang', '망상해변', '69'), ('chuam', '추암촛대바위', '70'), ('hanjae', '한재공원', '71'), ('imwon', '임원', '72')]),
  ('donghae-gyeongbuk', '동해안 자전거길(경북)', [('euneo', '울진은어다리', '73'), ('mangyang', '망양휴게소', '74'), ('wolsongjeong', '월송정', '75'), ('goraebul', '고래불해변', '76'), ('haemaji', '해맞이공원', '77')]),
  ('jeju', '제주환상 자전거길', [('yongduam', '용두암', '78'), ('darak', '다락쉼터', '79'), ('haegeoreum', '해거름마을공원', '80'), ('songaksan', '송악산', '81'), ('beophwan', '법환바당', '82'), ('soesokkak', '쇠소깍', None), ('pyoseon', '표선해변', '83'), ('seongsan', '성산일출봉', '84'), ('gimnyeong', '김녕성세기해변', '85'), ('hamdeok', '함덕서우봉해변', '86')]),
]

def clear_white(src: Path, dst: Path):
    """흰 바탕 위의 검은 그림이므로 어두운 만큼만 불투명하게 한다. 흰 종이에 올리면 원본과 같다."""
    a = Image.open(src).convert('RGBA'); flat = Image.new('RGBA', a.size, 'white'); flat.alpha_composite(a)
    ink = ImageChops.invert(flat.convert('L')); out = Image.new('LA', a.size, 0); out.putalpha(ink); out.save(dst, optimize=True)

def own(route: str, name: str) -> str:
    size = min(21, 104 / len(name)); e = html.escape
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect x="4" y="16" width="112" height="88" rx="6" fill="none" stroke="#1d5fa8" stroke-width="1.6" stroke-dasharray="5 4"/>'
            f'<g fill="#1d5fa8" text-anchor="middle" font-family="IBM Plex Sans KR, Apple SD Gothic Neo, Malgun Gothic, Noto Sans KR, sans-serif"><text x="60" y="38" font-size="9.5" font-weight="500">{e(route)}</text>'
            f'<text x="60" y="68" font-size="{size:.1f}" font-weight="700">{e(name)}</text><text x="60" y="92" font-size="9.5" font-weight="600">실제 도장 아님</text></g></svg>\n')

stamps = {}
for _, route, cells in ROUTES:
    for sid, name, n in cells:
        if sid in stamps: continue
        if n:
            clear_white(RAW / f'{n}.png', OUT / f'{sid}.png')
            stamps[sid] = dict(name=name, file=f'{sid}.png', kind='official', title=f'자전거행복나눔 인증수첩 안내, 인증센터별 스탬프 "{name}"', page=PAGE, image=IMG % n, got='2026-12-25', terms='bike-go-kr')
        else:
            (OUT / f'{sid}.svg').write_text(own(route, name), encoding='utf-8')
            stamps[sid] = dict(name=name, file=f'{sid}.svg', kind='own', title='이름과 노선만 넣은 자체 도장. 실제 도장 아님', terms='own')
data = dict(
    note='도장을 바꾸려면 이 폴더의 그림과 아래 file, kind, title, page, image, got, terms 를 고친다. kind 가 own 이면 실제 도장이 아니다. id 는 src/sections/cert-centers.ts 와 같다.',
    terms={
        'bike-go-kr': dict(holder='행정안전부 자전거행복나눔', status='프로젝트 주인의 결정으로 공개', footer='COPYRIGHT @ 행정안전부 ALL RIGHT RESRVED.', url='https://www.bike.go.kr/content.do?key=2008264401378',
            clause='이용약관 제15조 3항: 회원은 본 시스템의 서비스를 이용하여 얻은 정보를 본 시스템의 사전승낙 없이 복사, 복제, 변경, 번역, 출판, 방송 기타의 방법으로 사용하거나 이를 타인에게 제공할 수 없습니다.',
            license='공공누리 표시 없음', use='2026-12-28 프로젝트 주인이 사용 제한이 없다는 법령을 확인했다고 하고 공개를 결정함. 법령 이름은 기록되지 않았고, 작업자가 따로 확인하지 않음.', edit='흰 바탕을 투명하게 바꾼 것 외에는 고치지 않음'),
        'own': dict(holder='이 사이트', status='사용 가능', reason='원본 그림이 robots.txt 가 막은 /fileManager/ 에 있어 받지 않았다. 실제 도장 모양을 흉내 내지 않았다.'),
    },
    routes=[dict(id=i, name=n, stamps=[c[0] for c in cs]) for i, n, cs in ROUTES], stamps=stamps)
s = json.dumps(data, ensure_ascii=False, indent=1)
(OUT / 'stamps.json').write_text(s + '\n', encoding='utf-8')
print(len(stamps), '곳, 공식', sum(x['kind'] == 'official' for x in stamps.values()), '자체', [x['name'] for x in stamps.values() if x['kind'] == 'own'])
