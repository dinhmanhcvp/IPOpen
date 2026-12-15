from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.comments import Comment
wb=Workbook()
F=lambda **k: Font(name='Arial', size=10, **k)
BLUE=F(color='0000FF'); BOLD=F(bold=True); GREEN=F(color='008000'); TITLE=Font(name='Arial',size=13,bold=True)
YEL=PatternFill('solid',fgColor='FFFF00'); HEAD=PatternFill('solid',fgColor='DDEBF7')
NUM='#,##0;(#,##0);-'; NUM1='#,##0.0;(#,##0.0);-'; PCT='0.0%;(0.0%);-'
def style_all(ws):
    for row in ws.iter_rows():
        for c in row:
            if c.font is None or c.font.name!='Arial':
                c.font=Font(name='Arial',size=10,bold=c.font.bold if c.font else False,color=c.font.color if c.font else None)
# ---------- Giả định ----------
g=wb.active; g.title='GiaDinh'
g['A1']='GIẢ ĐỊNH – DỰ ÁN DỨATEX HUB (IP Open Connect 2026)'; g['A1'].font=TITLE
g['A2']='Chữ xanh dương = số nhập tay; ô vàng = giả định then chốt / đòn bẩy kịch bản. Đơn vị tiền: đồng/kg hoặc triệu đồng như ghi.'
rows=[
(4,'Giá bán xơ/cúi ghép (đ/kg)',338000,'Giá mục tiêu 13.000 USD/tấn – hồ sơ VietFiber',True),
(5,'Thu phế phẩm (đ/kg xơ)',3900,'Bảng tính hòa vốn VietFiber (slide ghi 4.680 – dùng số thấp)',False),
(6,'Giá mua xơ thô (đ/kg)',260000,'Bảng tính hòa vốn VietFiber',False),
(7,'Giá thành xơ thô tự sản xuất (đ/kg)',170000,'Đội ước tính; bottom-up ~70.000 đ/kg (thuyết minh mục 5.3); cần đo thực tế 2027',True),
(8,'Hao hụt nguyên liệu (%)',0.18,'46.800/260.000 theo bảng tính VietFiber',False),
(9,'Chi phí chế biến tại nhà máy (đ/kg)',13960,'Điện 5.021 + nhân công 3.667 + vận chuyển 2.000 + vật tư 2.222 + bao bì 1.050 (VietFiber)',False),
(10,'Phí gia công bông hóa 2027 (đ/kg)',45000,'Giả định – chờ VietFiber báo giá',True),
(11,'Bao bì, vận chuyển khi gia công (đ/kg)',2000,'Đội ước tính',False),
(12,'Công suất thiết kế nhà máy (kg/tháng)',45000,'1,5 tấn/ngày – hồ sơ chuyển giao VietFiber',False),
(13,'Hệ số sản lượng (đòn bẩy kịch bản)',1.0,'1,0 = kế hoạch; 0,8 = chỉ đạt 80%',True),
(14,'Hệ số giá bán (đòn bẩy kịch bản)',1.0,'1,0 = 338.000; 0,95 = giảm 5%',True),
(15,'Vốn lưu động (số tháng biến phí)',1.5,'Đội',False),
(16,'Thuế TNDN',0.2,'Thuế suất phổ thông, chưa tính ưu đãi',False),
(17,'Suất chiết khấu',0.12,'Đội',False),
(18,'Gói chuyển giao công nghệ + thiết bị (triệu đ)',25000,'Hồ sơ VietFiber',False),
(19,'Khấu hao nhà máy (năm)',10,'Đội (thận trọng hơn 20 năm của tác giả)',False),
(20,'Khấu hao trạm tách xơ (năm)',5,'Đội',False),
(21,'Vốn góp đợt 1 – Q1/2027 (triệu đ)',5000,'Phương án gọi vốn',False),
(22,'Vốn góp đợt 2 – Q4/2027 (triệu đ)',25000,'Phương án gọi vốn',False),
]
g['A3']='Thông số';g['B3']='Giá trị';g['C3']='Nguồn / ghi chú'
for c in ('A3','B3','C3'): g[c].font=BOLD; g[c].fill=HEAD
for r,l,v,src,key in rows:
    g.cell(r,1,l); c=g.cell(r,2,v); c.font=BLUE; g.cell(r,3,src)
    c.number_format = PCT if isinstance(v,float) and v<1 and r not in (13,14,15) else ('0.00' if r in (13,14,15) else NUM)
    if key: c.fill=YEL
g['A24']='Giả định theo năm'; g['A24'].font=BOLD
yrs=['2027','2028','2029','2030','2031']
for i,y in enumerate(yrs):
    c=g.cell(25,3+i,y); c.font=BOLD; c.fill=HEAD; c.alignment=Alignment(horizontal='center')
g['A25'].fill=HEAD; g['B25']='Ghi chú'; g['B25'].font=BOLD; g['B25'].fill=HEAD
ts=[
(26,'Sản lượng thuê gia công (tấn)',[96,0,0,0,0],NUM,'8 tấn/tháng tại nhà máy VietFiber'),
(27,'Huy động công suất nhà máy riêng',[0,0.6,0.8,0.9,0.9],PCT,'Nhà máy vận hành từ 2028'),
(28,'Tỷ lệ xơ thô tự sản xuất',[0.5,0.5,0.6,0.6,0.6],PCT,'Trạm tách xơ tại HTX'),
(29,'Định phí tiền mặt (triệu đ)',[1800,3840,3840,3840,3840],NUM,'Thuê xưởng 1.200 + bộ máy 1.440 + bán hàng/khác 1.200'),
(30,'Đầu tư trạm tách xơ (triệu đ)',[1500,1000,1000,0,0],NUM,'4 máy/đợt'),
(32,'Nhà máy vận hành (1 = có khấu hao)',[0,1,1,1,1],'0',''),
]
for r,l,vals,fmt,note in ts:
    g.cell(r,1,l); g.cell(r,2,note)
    for i,v in enumerate(vals):
        c=g.cell(r,3+i,v); c.font=BLUE; c.number_format=fmt
g['A31']='Đầu tư nhà máy (triệu đ)'; g['B31']='Giải ngân Q4/2027'
g['C31']='=$B$18'; g['C31'].number_format=NUM
for col in 'DEFG': g[f'{col}31']=0; g[f'{col}31'].font=BLUE; g[f'{col}31'].number_format=NUM
g.column_dimensions['A'].width=44; g.column_dimensions['B'].width=16; g.column_dimensions['C'].width=14
for col in 'DEFG': g.column_dimensions[col].width=12
g.column_dimensions['C'].width=14
# notes column C for rows 4-22 is long text; widen via wrap
for r in range(4,23): g.cell(r,3).alignment=Alignment(wrap_text=False)
# ---------- Kết quả ----------
k=wb.create_sheet('KetQua')
k['A1']='KẾT QUẢ KINH DOANH, DÒNG TIỀN VÀ HIỆU QUẢ ĐẦU TƯ (triệu đồng, trừ khi ghi khác)'; k['A1'].font=TITLE
k['A2']='Mọi ô là công thức liên kết sang sheet GiaDinh. Đổi giả định ở GiaDinh, toàn bộ bảng tự tính lại.'
for i,y in enumerate(yrs):
    c=k.cell(4,3+i,y); c.font=BOLD; c.fill=HEAD; c.alignment=Alignment(horizontal='center')
k['A4']='Chỉ tiêu'; k['A4'].font=BOLD; k['A4'].fill=HEAD; k['B4'].fill=HEAD
G="GiaDinh!"
lines={
5:('Sản lượng bán (tấn)','=({G}{c}26+{G}{c}27*{G}$B$12*12/1000)*{G}$B$13',NUM),
6:('Giá xơ thô bình quân (đ/kg)','=(1-{G}{c}28)*{G}$B$6+{G}{c}28*{G}$B$7',NUM),
7:('Biến phí (đ/kg xơ bông hóa)','={c}6*(1+{G}$B$8)+IF({G}{c}26>0,{G}$B$10+{G}$B$11,{G}$B$9)',NUM),
8:('Doanh thu','={c}5*({G}$B$4*{G}$B$14+{G}$B$5)/1000',NUM1),
9:('Biến phí','={c}5*{c}7/1000',NUM1),
10:('Số dư đảm phí','={c}8-{c}9',NUM1),
11:('Định phí tiền mặt','={G}{c}29',NUM1),
12:('EBITDA','={c}10-{c}11',NUM1),
13:('Khấu hao nhà máy','={G}$B$18/{G}$B$19*{G}{c}32',NUM1),
14:('Khấu hao trạm','=SUM({G}$C$30:{c}30)/{G}$B$20',NUM1),
15:('Lợi nhuận trước thuế','={c}12-{c}13-{c}14',NUM1),
16:('Thuế TNDN','=MAX(0,{c}15)*{G}$B$16',NUM1),
17:('Lợi nhuận sau thuế','={c}15-{c}16',NUM1),
18:('Biên lợi nhuận ròng','=IF({c}8=0,0,{c}17/{c}8)',PCT),
20:('DÒNG TIỀN',None,None),
21:('LNST + khấu hao','={c}17+{c}13+{c}14',NUM1),
22:('Vốn lưu động cuối kỳ','={c}9/12*{G}$B$15',NUM1),
23:('Tăng vốn lưu động',None,NUM1),
24:('Đầu tư (nhà máy + trạm)','={G}{c}30+{G}{c}31',NUM1),
25:('Dòng tiền tự do','={c}21-{c}23-{c}24',NUM1),
26:('Dòng tiền lũy kế','=SUM($C$25:{c}25)',NUM1),
27:('Vốn góp cổ phần',None,NUM1),
28:('Số dư tiền cuối kỳ',None,NUM1),
}
cols='CDEFG'
for r,(lab,f,fmt) in lines.items():
    k.cell(r,1,lab)
    if r in (10,12,17,25): k.cell(r,1).font=BOLD
    if r==20: k.cell(r,1).font=BOLD; continue
    for i,c in enumerate(cols):
        if f: k[f'{c}{r}']=f.format(G=G,c=c)
        k[f'{c}{r}'].number_format=fmt
        if r in (10,12,17,25): k[f'{c}{r}'].font=BOLD
for i,c in enumerate(cols):
    k[f'{c}23']= '=C22' if c=='C' else f'={c}22-{cols[i-1]}22'
    k[f'{c}27']= f'={G}$B$21+{G}$B$22' if c=='C' else 0
    k[f'{c}28']= '=C27+C25' if c=='C' else f'={cols[i-1]}28+{c}27+{c}25'
k['A30']='CHỈ TIÊU HIỆU QUẢ (5 năm, không tính giá trị cuối kỳ)'; k['A30'].font=BOLD
ind=[
(31,'NPV @ suất chiết khấu (triệu đ)','=NPV(GiaDinh!$B$17,C25:G25)',NUM),
(32,'IRR','=IRR(C25:G25)',PCT),
(33,'Thời gian hoàn vốn (năm)','=COUNTIF(C26:G26,"<0")+(-INDEX(C26:G26,COUNTIF(C26:G26,"<0")))/INDEX(C25:G25,COUNTIF(C26:G26,"<0")+1)','0.0'),
(34,'Số dư đảm phí/kg khi ổn định – 2030 (đ)','=GiaDinh!$B$4*GiaDinh!$B$14+GiaDinh!$B$5-F7',NUM),
(35,'Điểm hòa vốn (tấn/năm, 2030)','=(F11+F13+F14)*1000/C34',NUM),
(36,'Điểm hòa vốn (% công suất thiết kế)','=C35/(GiaDinh!$B$12*12/1000)',PCT),
]
for r,l,f,fmt in ind:
    k.cell(r,1,l); k[f'C{r}']=f; k[f'C{r}'].number_format=fmt; k[f'C{r}'].font=BOLD
k['D33']='Công thức giả định dòng tiền lũy kế đổi dấu một lần'
k.column_dimensions['A'].width=40
for c in cols: k.column_dimensions[c].width=13
# ---------- So sánh ----------
s=wb.create_sheet('SoSanhTacGia')
s['A1']='KINH TẾ ĐƠN VỊ: PHƯƠNG ÁN THAM CHIẾU CỦA TÁC GIẢ vs DỨATEX HUB (đ/kg xơ bông hóa, giai đoạn ổn định)'; s['A1'].font=TITLE
hdr=['Khoản','Chỉ mua xơ thô (tác giả)','DứaTex Hub (60% tự sản xuất)']
for i,h in enumerate(hdr):
    c=s.cell(3,1+i,h); c.font=BOLD; c.fill=HEAD
rws=[
(4,'Doanh thu (xơ + phế phẩm)','=GiaDinh!B4*GiaDinh!B14+GiaDinh!B5','=GiaDinh!B4*GiaDinh!B14+GiaDinh!B5'),
(5,'Chi phí xơ thô bình quân','=GiaDinh!B6','=(1-GiaDinh!E28)*GiaDinh!B6+GiaDinh!E28*GiaDinh!B7'),
(6,'Hao hụt','=B5*GiaDinh!B8','=C5*GiaDinh!B8'),
(7,'Chi phí chế biến khác','=GiaDinh!B9','=GiaDinh!B9'),
(8,'Số dư đảm phí/kg','=B4-B5-B6-B7','=C4-C5-C6-C7'),
(9,'Tỷ lệ số dư đảm phí','=B8/B4','=C8/C4'),
]
for r,l,b,c_ in rws:
    s.cell(r,1,l); s[f'B{r}']=b; s[f'C{r}']=c_
    fmt=PCT if r==9 else NUM
    s[f'B{r}'].number_format=fmt; s[f'C{r}'].number_format=fmt
    s[f'B{r}'].font=GREEN if r in (4,5,7) else Font(name='Arial',size=10)
s['A8'].font=BOLD
s['A11']='Ghi chú: phương án tham chiếu của tác giả (slide Kế hoạch khởi nghiệp) – hòa vốn ở ~55% công suất, thu hồi 25 tỷ trong ~5,58 năm.'
s.column_dimensions['A'].width=32; s.column_dimensions['B'].width=26; s.column_dimensions['C'].width=30
# ---------- Độ nhạy ----------
d=wb.create_sheet('DoNhay')
d['A1']='PHÂN TÍCH ĐỘ NHẠY (5 năm, không tính giá trị cuối kỳ)'; d['A1'].font=TITLE
d['A2']='Kết quả thu được bằng cách đổi các ô vàng ở sheet GiaDinh (B7, B13, B14, B6) và đọc NPV/IRR/hoàn vốn ở sheet KetQua. Đây là giá trị chụp lại, không phải công thức.'
h=['Kịch bản','Thay đổi ở GiaDinh','IRR','NPV @12% (triệu đ)','Hoàn vốn (năm)','LNST 2031 (triệu đ)']
for i,x in enumerate(h):
    c=d.cell(4,1+i,x); c.font=BOLD; c.fill=HEAD
import io,contextlib,sys,os
sys.path.insert(0,os.path.dirname(__file__))
from financial_model import run
sc=[('Cơ sở','—',{}),
('Giá mua xơ thô +5%','B6 = 273.000',dict(raw_buy=273000)),
('Sản lượng chỉ đạt 80%','B13 = 0,8',dict(util_mult=.8)),
('Giá bán −5%','B14 = 0,95',dict(price=321100)),
('Xơ thô tự sản xuất 200.000 đ/kg','B7 = 200.000',dict(raw_self=200000)),
('Giá bán −10%','B14 = 0,90',dict(price=304200)),
('Xấu kép: giá −5% và xơ thô 200.000','B14 = 0,95; B7 = 200.000',dict(price=321100,raw_self=200000)),
('Đối chứng: mua 100% xơ thô','B7 = 260.000',dict(raw_self=260000)),
]
for i,(n,chg,kw) in enumerate(sc):
    with contextlib.redirect_stdout(io.StringIO()):
        R,cf,cum,irr,npv,pb=run(**kw)
    r=5+i
    d.cell(r,1,n); d.cell(r,2,chg)
    c=d.cell(r,3, irr if irr==irr and irr>-1 else None); c.number_format=PCT
    if not (irr==irr) or irr<-0.99: d.cell(r,3,'âm')
    c=d.cell(r,4,round(npv)); c.number_format=NUM
    d.cell(r,5, round(pb,1) if pb else '> 5 năm')
    c=d.cell(r,6,round(R[-1]['ni'])); c.number_format=NUM
    for cc in range(3,7): d.cell(r,cc).font=BLUE
d['A14']='Ngưỡng an toàn (NPV 5 năm = 0): giá bán ≥ 304.400 đ/kg (−10%); giá thành xơ thô tự sản xuất ≤ 217.500 đ/kg; sản lượng ≥ 48% kế hoạch.'
d['A15']='Tham khảo vòng đời 10 năm (2027–2036, dòng tiền 2032–2036 bằng 2031): IRR cơ sở 68%, NPV 101 tỷ; xấu kép IRR 30%.'
d.column_dimensions['A'].width=38; d.column_dimensions['B'].width=26
for c in 'CDEF': d.column_dimensions[c].width=18
for ws in wb.worksheets:
    for row in ws.iter_rows():
        for c in row:
            f=c.font
            c.font=Font(name='Arial',size=f.size if f.size else 10,bold=f.bold,color=f.color)
    ws.sheet_view.showGridLines=True
wb.save(os.path.join(os.path.dirname(__file__),'..','data','DuaTex Hub - Bang tinh tai chinh.xlsx'))
print('saved')
