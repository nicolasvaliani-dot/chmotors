// Los modelos de la vitrina no constituyen un listado de stock. Cada referencia se acredita en el visor.
window.CH_SRC = (name) => (window.CH_ASSETS || {})[name] || name;
window.CH_STUDIO = (() => {
  const front = (id) => ({file: 'assets/fotos/'+id+'.webp', name:'Exterior', origin:'CH Motors'});
  const photo = (id,name,origin,source,note) => ({file:'assets/referencias/'+id+'.jpg',name,origin,source,note});
  return {
    corvette: {
      car:'Corvette', model:'Corvette C8', key:'corvette', w:1034,h:478,
      about:'Baúl delantero', caption:'El motor está detrás de los asientos. El espacio delantero queda libre para el equipaje.',
      album:[
        front('corvette'),
        photo('baul','Baúl delantero','West Coast Exotic Cars','https://www.westcoastexoticcars.com/used-vehicle-2022-chevrolet-corvette-2lt-c-2067/','El C8 tiene dos espacios de carga, uno adelante y otro detrás del motor.'),
        photo('porton','Portón trasero','Vegas Auto Gallery','https://www.vegasautogallery.com/used-vehicle-2020-chevrolet-corvette-stingray-c-1402/','En el Stingray Coupé, el portón de vidrio da acceso al motor y al baúl trasero.'),
        photo('lt2','V8 central','WhichCar','https://www.whichcar.com.au/features/chevrolet-c8-corvette-lt2-v8-examined','En el C8 Stingray, el V8 LT2 de 6,2 litros va entre el habitáculo y el eje trasero.')
      ],
      engine:3,plate:1, spot:[.302,.365],
      tracks:['M86 158 Q88 190 102 226 M71 171 53 203','M455 237 Q531 193 686 151 M683 153 Q656 164 636 208'],
      rays:[[79,196,25,1],[561,204,33,1],[599,192,25,.6]],
      // Puntos de control de la superficie, en píxeles de la foto de CH.
      hinge:[[227,134],[702,126]], edge:[[145,210],[153,215],[183,219],[221,221],[261,224],[302,224],[348,223],[394,221],[443,218]],
      bend:[-26,-10], rise:326, angle:68, sweep:162, lift:17, rim:'#e8ecf2',
      bayUV:[[[324,461],[1137,464]],[[331,675],[939,702]]], uvScale:[1363,910],
      lidUV:[[[330,331],[1090,359]],[[383,115],[490,52],[540,71],[600,52],[643,38],[699,53],[755,70],[800,53],[937,111]]],
      tint:'#f7faff'
    },
    g63: {
      car:'G 63', model:'G 63', key:'g63', w:996,h:632,
      about:'V8 biturbo', caption:'El V8 de 4,0 litros va adelante. Los dos indicadores de giro quedan sobre los guardabarros al abrir el capot.',
      album:[
        front('g63'),
        photo('g63','Capot abierto','Autohome','https://www.autohome.com.cn/ask/1399081.html','Las luces de giro del Clase G están sobre los guardabarros. Quedan fijas al levantar el capot.'),
        photo('amg','V8 biturbo','Exotic Car Trader','https://www.exoticcartrader.com/listing/2020-mercedes-benz-amg-g63-4matic-1','Vista lateral del V8 biturbo de 4,0 litros del Mercedes-AMG G 63.')
      ],
      engine:2,plate:1,spot:[.385,.333],
      tracks:['M70 259a22 34 0 1 1 -.2 0','M472 258a38 37 0 1 1 -.2 0'],
      rays:[[71,294,23,.9],[470,294,33,1]],
      hinge:[[239,190],[701,186]],edge:[[116,232],[130,233],[173,233],[219,233],[265,233],[308,233],[348,233],[381,232],[402,231]],
      bend:[-34,-3],rise:314,angle:67,sweep:210,lift:17,rim:'#9ba3b1',
      bayUV:[[[176,221],[626,221]],[[155,438],[656,438]]],uvScale:[800,600],
      lidUV:[[[160,207],[655,207]],[[130,0],[678,0]]],tint:'#cdd4e1'
    },
    bmw: {
      car:'Serie 4', model:'Serie 4 Coupé', key:'bmw', w:1089,h:425,
      about:'Motor del 428i', caption:'Esta vista muestra el cuatro cilindros turbo de un 428i Coupé. La versión del auto de CH está por confirmar.',
      album:[
        front('bmw'),
        photo('coupe','Capot abierto','Next Ride Motors','https://www.nextridemotors.com/details-2014-bmw-4_series-2014_bmw_4_series_428i_coupe_2_0l_1~owner_615~730~9991-used-wba3n3c51ek231747.html','Vista frontal de un 428i Coupé de la misma generación.'),
        photo('bmw','Motor del 428i','Jonathan Motorcars','https://www.jonathanmotorcars.com/2014-bmw-4-series-428i-xdrive-c-1334.htm','Este 428i tiene un cuatro cilindros turbo de 2,0 litros. La motorización de la unidad de CH está por confirmar.')
      ],
      engine:2,plate:1,spot:[.266,.315],
      tracks:['M37 162 Q43 177 53 180 L66 181 M38 177 Q39 198 52 198 L61 196 64 188','M293 213 309 231 336 233 354 216 M351 216 363 232 392 231 414 209 M283 205 401 203 444 201'],
      rays:[[49,182,22,.85],[325,217,28,1],[378,217,26,.9],[358,319,18,.7]],
      hinge:[[202,100],[622,120]],edge:[[62,150],[80,151],[111,154],[148,158],[190,162],[233,169],[278,177],[318,184],[358,191]],
      bend:[-45,-16],rise:318,angle:69,sweep:190,lift:18,rim:'#ab1a27',
      bayUV:[[[114,124],[528,124]],[[57,246],[570,256]]],uvScale:[640,480],
      lidUV:[[[100,81],[529,81]],[[79,0],[562,0]]],tint:'#f3454c'
    }
  };
})();
