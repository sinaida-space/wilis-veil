// The programme and character finder only need these credits.
export const PRODUCTIONS = [
  { id: 'coralli', name: 'Coralli and Perrot', place: 'Paris Opéra', year: '1841' },
  { id: 'petipa', name: 'Marius Petipa', place: 'Imperial Ballet, St Petersburg', year: '1884 to 1903' },
  { id: 'fokine', name: 'Ballets Russes', place: 'Paris', year: '1910' },
  { id: 'lifar', name: 'Serge Lifar', place: 'Paris Opéra', year: '1932' },
  { id: 'alonso', name: 'Alicia Alonso', place: 'National Ballet of Cuba, Havana', year: '1963' },
  { id: 'wright', name: 'Peter Wright', place: 'The Royal Ballet', year: '1985' },
  { id: 'ek', name: 'Mats Ek', place: 'Cullberg Ballet', year: '1982' },
  { id: 'dth', name: 'Creole Giselle', place: 'Dance Theatre of Harlem', year: '1984' },
  { id: 'dawson', name: 'David Dawson', place: 'Semperoper Ballett, Dresden', year: '2008' },
  { id: 'khan', name: 'Akram Khan', place: 'English National Ballet', year: '2016' },
  { id: 'masilo', name: 'Dada Masilo', place: 'Co-produced by Sadler’s Wells', year: '2017' },
  { id: 'ratmansky', name: 'Alexei Ratmansky', place: 'Bolshoi Theatre, Moscow', year: '2019' },
  { id: 'eifman', name: 'Boris Eifman', place: 'Eifman Ballet, St Petersburg', year: '1997' },
  { id: 'skeaping', name: 'Mary Skeaping', place: 'Royal Swedish Ballet and London Festival Ballet', year: '1953 and 1971' },
  { id: 'pnb', name: 'Pacific Northwest Ballet', place: 'Seattle', year: '2011' },
  { id: 'pob', name: 'Patrice Bart and Eugène Polyakov', place: 'Paris Opéra', year: '1991' },
  { id: 'inger', name: 'Johan Inger', place: 'Paris Opéra', year: '2027', status: 'Announced: premiere on 25 June 2027. Described from the Opéra’s page.' },
];
export const byYear = (a, b) => parseInt(a.year, 10) - parseInt(b.year, 10);
