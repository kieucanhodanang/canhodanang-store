// Traditional eight-mansion lookup. Input is the already-determined lunar birth year.
export const directions=['Bắc','Đông Bắc','Đông','Đông Nam','Nam','Tây Nam','Tây','Tây Bắc'];
const names=['Sinh khí','Thiên y','Diên niên','Phục vị','Họa hại','Lục sát','Ngũ quỷ','Tuyệt mệnh'];
// Each row contains direction indices in the order of names above.
const rows={1:[3,2,4,0,6,7,1,5],2:[1,6,7,5,2,4,3,0],3:[4,0,3,2,5,1,7,6],4:[0,4,2,3,7,6,5,1],6:[6,1,5,7,3,0,2,4],7:[7,5,1,6,0,3,4,2],8:[5,7,6,1,4,2,0,3],9:[2,3,0,4,1,5,6,7]};
const cung={1:['Khảm','Thủy'],2:['Khôn','Thổ'],3:['Chấn','Mộc'],4:['Tốn','Mộc'],6:['Càn','Kim'],7:['Đoài','Kim'],8:['Cấn','Thổ'],9:['Ly','Hỏa']};
const stems=['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
const branches=['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
const napAm=['Hải Trung Kim','Lư Trung Hỏa','Đại Lâm Mộc','Lộ Bàng Thổ','Kiếm Phong Kim','Sơn Đầu Hỏa','Giản Hạ Thủy','Thành Đầu Thổ','Bạch Lạp Kim','Dương Liễu Mộc','Tuyền Trung Thủy','Ốc Thượng Thổ','Tích Lịch Hỏa','Tùng Bách Mộc','Trường Lưu Thủy','Sa Trung Kim','Sơn Hạ Hỏa','Bình Địa Mộc','Bích Thượng Thổ','Kim Bạch Kim','Phúc Đăng Hỏa','Thiên Hà Thủy','Đại Trạch Thổ','Thoa Xuyến Kim','Tang Đố Mộc','Đại Khê Thủy','Sa Trung Thổ','Thiên Thượng Hỏa','Thạch Lựu Mộc','Đại Hải Thủy'];
const mod=(x,n)=>((x%n)+n)%n;
const root=n=>1+mod(n-1,9);
export function calculateBatTrach(year,sex,direction=''){
 if(!Number.isInteger(year)||year<1900||year>2099||!['nam','nu'].includes(sex)|| (direction!==''&&!directions.includes(direction)))throw new RangeError('Nhập năm sinh âm lịch từ 1900 đến 2099, giới tính và hướng hợp lệ.');
 const n=root(year);
 let number=root(sex==='nam'?11-n:n+4);
 if(number===5)number=sex==='nam'?2:8;
 const [palace,element]=cung[number];
 const east=[1,3,4,9].includes(number);
 const cycle=mod(year-1984,60);
 const sectors=directions.map((label,i)=>{const rank=rows[number].indexOf(i);return {direction:label,name:names[rank],good:rank<4,rank};});
 return {year,sex,number,palace,element,group:east?'Đông tứ mệnh':'Tây tứ mệnh',canChi:stems[cycle%10]+' '+branches[cycle%12],napAm:napAm[Math.floor(cycle/2)],sectors,selected:sectors.find(s=>s.direction===direction)||null};
}
