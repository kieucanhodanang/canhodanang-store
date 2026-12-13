const hoang=['Nhất Cát','Nhì Nghi','Tam Địa Sát','Tứ Tấn Tài','Ngũ Thọ Tử','Lục Hoang Ốc'];
const kim={1:'Kim Lâu Thân',3:'Kim Lâu Thê',6:'Kim Lâu Tử',8:'Kim Lâu Súc'};
// Branch indices: Tý=0 ... Hợi=11; each tam-hop group has a three-year Tam Tai sequence.
const tam=[[2,3,4],[11,0,1],[8,9,10],[5,6,7]];
const branch=y=>((y-1984)%12+12)%12;
export function calculateBuildingAge(birth,year){if(!Number.isInteger(birth)||!Number.isInteger(year)||birth<1900||year>2099||year<birth||year-birth+1<10||year-birth+1>120)throw new RangeError('Nhập năm âm lịch hợp lệ, tuổi mụ từ 10 đến 120.');const age=year-birth+1;const i=(Math.floor(age/10)-1+age%10)%6;const kimLau=kim[age%9]||null;const hoangGood=[0,1,3].includes(i);const tamTai=tam[branch(birth)%4].includes(branch(year));return {age,kimLau,hoangOc:hoang[i],hoangGood,tamTai,good:!kimLau&&hoangGood&&!tamTai};}
