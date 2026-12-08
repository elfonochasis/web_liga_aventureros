/**
 * Conjuros de «Aventuras en la Marca del Este» reconstruidos a mano.
 *
 * En caja_roja.pdf.md varias páginas (líneas 3028-3030, 3164, 3426-3436, 3618-3707, 3734,
 * 4206-4214, 4947, 5484-5490, 5966-5968) tienen las dos/tres columnas fundidas en una sola
 * línea, o bien el rótulo del conjuro quedó dentro de la línea de estadísticas. Aquí se
 * separan siguiendo el texto del libro (sin reescribir reglas; sólo se reordena el texto
 * entrelazado y se unen los trozos partidos). `src` = línea del markdown de origen.
 *
 * { list, level, name, range, duration, description, src }
 */
export const MANUAL_SPELLS = [
  // ───────────── Mago/Elfo 3 (líneas 3028-3030) ─────────────
  {
    list: "mago", level: 3, name: "Acelerar", range: "80 metros", duration: "3 turnos", src: 3028,
    description:
      "Este hechizo permitirá al conjurador acelerar los movimientos de una criatura, o hasta un máximo de veinte receptores que pueden llegar a ser afectados a un tiempo en un radio de veinte metros. Una criatura bajo los efectos de este conjuro puede doblar el número de sus ataques en un asalto; así como duplicar su rango de movimiento, inclusive volando, nadando, corriendo, escalando, etc. Sin embargo, un conjurador afectado por este hechizo no podrá en ningún caso lanzar más de un conjuro por asalto. Los efectos de este hechizo no son acumulativos.",
  },
  {
    list: "mago", level: 3, name: "Caballo fantasmal de Karkemish", range: "Contacto", duration: "1 hora/nivel", src: 3028,
    description:
      "Este hechizo crea un caballo fantasmal, que sólo puede ser montado por el lanzador del conjuro o por la persona que designe. El aspecto de la criatura es de color negro en todo su cuerpo excepto los cascos que son de una sustancia etérea parecida al humo y que evitan que la montura haga ruido cuando se desplaza. La montura tiene CA 2 y 10 PG, más 1 PG por nivel de lanzador. Si pierde todos sus puntos de golpe la criatura desaparece, y si está siendo montada en ese momento el jinete caerá al suelo y sufrirá 1d6 PG por cada diez metros de índice de movimiento. El corcel tendrá un índice de movimiento de cinco metros por nivel de lanzador y puede transportar al jinete más diez kilos por nivel de lanzador hasta un máximo de cien. Además las monturas tendrán los siguientes poderes según el nivel de lanzador: Nivel 10: podrá caminar por el agua como si fuera tierra firme. Nivel 15: podrá caminar por el aire como si fuera tierra firme en el caso de que tuviera que cruzar un precipicio o un abismo de un máximo de 150 metros. Nivel 20: podrá volar y su índice de movimiento será como el propio de un pegaso.",
  },
  {
    list: "mago", level: 3, name: "Bola de fuego", range: "80 metros", duration: "Instantánea", src: 3030,
    description:
      "El lanzador señala con su mano al objetivo, al tiempo que se forma una bola incandescente de fuego del tamaño de una nuez en la punta de su dedo índice, que vuela velozmente hasta el objetivo a su orden (siempre que se encuentre dentro de su alcance) estallando al impactar en una gran bola de fuego que produce 1d6 puntos de golpe por nivel del lanzador a todos los objetos y criaturas en una radio de siete metros. Las víctimas del conjuro tienen derecho a una tirada de salvación contra conjuros que, si resulta exitosa, reducirá el daño producido a la mitad.",
  },
  // ───────────── Mago/Elfo 3 (línea 3164) ─────────────
  {
    list: "mago", level: 3, name: "Retener muertos vivientes", range: "20 metros", duration: "1d4 asaltos + 4 asaltos/nivel", src: 3164,
    description:
      "Este conjuro permite al mago retener e inmovilizar a 1d4 muertos vivientes. En total el mago puede retener tantos dados de golpe de criaturas como nivel tenga. Por ejemplo, en nivel 6 podrá retener un máximo de 6 dados de golpe de criaturas muertas vivientes. El conjuro afecta primero a las criaturas con menos dados de golpe. Las criaturas han de encontrarse dentro del campo de visión del lanzador y del alcance del conjuro para verse afectadas por el mismo. Si los muertos vivientes no tienen capacidad mental, como zombis, esqueletos y demás, el conjuro les afecta automáticamente; el resto de criaturas tienen derecho a una tirada de salvación contra conjuros para no verse afectadas por los efectos del hechizo.",
  },
  {
    list: "mago", level: 3, name: "Rayo eléctrico", range: "60 metros", duration: "Instantánea", src: 3164,
    description:
      "El lanzador podrá conjurar un potente rayo eléctrico que golpeará a la criatura u objeto de su elección dentro del alcance efectivo del conjuro. Este rayo causa 1d6 puntos de golpe por nivel del lanzador y surgirá de la mano extendida del mago. De igual modo, el rayo inflamará objetos combustibles y dañará todo aquello que encuentre a su paso. La víctima del conjuro tiene derecho a una tirada de salvación contra conjuros que, de resultar exitosa, reducirá el daño producido a la mitad.",
  },
  {
    list: "mago", level: 3, name: "Respirar bajo el agua", range: "10 metros", duration: "1 día", src: 3164,
    description:
      "El conjurador, u otra criatura elegida por el lanzador, pueden respirar normalmente bajo el agua como si se encontrara en la superficie.",
  },
  {
    list: "mago", level: 3, name: "Runas explosivas", range: "Contacto", duration: "Especial", src: 3164,
    description:
      "Una vez desencadenado el conjuro, el mago traza unas runas mágicas en un libro, pergamino, mapa u objeto similar, estas runas sólo podrán ser leídas por las personas que designe el lanzador. Si alguien intenta leer las runas y no está autorizado, explotan causando 6d4 + 6 puntos de golpe en un área de 5 metros de diámetro. No hay tirada de salvación que evite el daño y afectará a todas las criaturas dentro del área. Las runas se podrán ver perfectamente y sólo hay un 10% de probabilidades de ser detectadas como runas explosivas, aunque el ladrón puede identificarlas con su habilidad de buscar trampas. Las runas sólo pueden eliminarse a voluntad del lanzador o mediante un conjuro de Disipar magia.",
  },
  // ───────────── Mago/Elfo 5 (líneas 3426-3436) ─────────────
  {
    list: "mago", level: 5, name: "Cono de frío", range: "0", duration: "Instantáneo", src: 3430,
    description:
      "Una vez desencadenado el efecto del conjuro se crea un cono de frío que comienza en la mano del lanzador, de 1,5 metros de largo por nivel del lanzador y 0,5 metros de diámetro por nivel del lanzador. Todas las criaturas que entren en contacto con el cono de frío sufren 1d6+1 puntos de golpe por nivel de lanzador. El daño es por frío, así las criaturas protegidas contra el frío sufrirán menos daño, y las criaturas de fuego sufrirán el doble de daño.",
  },
  {
    list: "mago", level: 5, name: "Crear objeto", range: "10 metros", duration: "Especial", src: 3430,
    description:
      "Mediante este conjuro el mago puede atraer de los planos elementales material para crear un objeto inerte, que puede ser de naturaleza vegetal, como una cuerda, madera, etcétera, o de naturaleza mineral, tal como metal, piedra, cristal, etc. El tamaño del objeto vendrá determinado por el nivel del lanzador con un volumen de 0,25 metros cúbicos por nivel de lanzador. La duración del conjuro dependerá del material elegido, siendo de 2 horas por nivel si es material vegetal y 1 hora por nivel para material mineral, excepto metales preciosos y gemas, que será de 10 minutos por nivel.",
  },
  {
    list: "mago", level: 5, name: "Convocar monstruos III", range: "50 metros", duration: "4 asaltos + 1 asalto/nivel", src: 3432,
    description: "El conjuro funciona igual que Convocar monstruos I, con la diferencia que llama 1d6 monstruos de 3 DG.",
  },
  {
    list: "mago", level: 5, name: "Crear muertos vivientes", range: "10 metros", duration: "Permanente", src: 3436,
    description:
      "Este conjuro permite al mago crear muertos vivientes, para ello es necesario que disponga de restos humanoides o huesos, una vez lanzado el conjuro estos restos se reaniman y obedecen las órdenes del mago, hasta que sean destruidos. Los monstruos creados serán zombis o esqueletos en función del estado de los restos reanimados. En total el mago puede crear tantos esqueletos de 1 dado de golpe como nivel de lanzador tenga, así como zombis de 2 dados de golpe por cada dos niveles. Por ejemplo, un mago de nivel cuatro que empleara este conjuro podría decidir levantar cuatro esqueletos, dos zombis o dos esqueletos y un zombi. Una vez expira el conjuro, el mago ya no ejercerá ningún tipo de control sobre los muertos vivientes.",
  },
  {
    list: "mago", level: 5, name: "Contactar con otro plano", range: "0", duration: "Especial", src: 3436,
    description:
      "Este conjuro permite al lanzador contactar mentalmente con otro plano de existencia y recibir ayuda o consejo de las criaturas y poderes allí existentes. El conjurador podrá formular preguntas concretas que serán respondidas de manera sencilla («sí», «no», «tal vez», «irrelevante», «poco importante» u otras contestaciones similares, según el criterio del Narrador). El lanzador podrá formular un total de tres preguntas, existiendo la posibilidad de que la respuesta ofrecida sea intencionadamente falsa (el Narrador debe lanzar secretamente 1d6, si obtiene un 1 en el dado, la respuesta ofrecida será falsa).",
  },
  // ───────────── Mago/Elfo 6 (líneas 3618-3707) ─────────────
  {
    list: "mago", level: 6, name: "Contingencia", range: "0", duration: "1 día/nivel", src: 3618,
    description:
      "Este conjuro ha de ser lanzado conjuntamente con otro a elección del lanzador. Éste dictará unas condiciones bajo las que el otro conjuro entrará en acción, por ejemplo un mago puede lanzar un conjuro de contingencia a la vez que un proyectil mágico y especificar que se desencadene si ve a un orco. Si el mago ve a un orco, mientras el conjuro de contingencia está activo, automáticamente lanza un conjuro de proyectil mágico contra el orco y además puede hacer otra acción durante su turno. El conjuro ha de ser al menos tres niveles inferior al máximo que pueda lanzar el mago, es decir, si puede lanzar conjuros de nivel 7, podrá lanzar junto al conjuro de contingencia uno de nivel 4. Únicamente se puede lanzar un conjuro de contingencia a la vez, si se vuelve a lanzar junto a otro conjuro diferente, el primer efecto desaparece.",
  },
  {
    list: "mago", level: 6, name: "Controlar el clima", range: "0", duration: "Leer descripción del conjuro", src: 3620,
    description:
      "Una vez transcurridos 1d4 asaltos tras lanzar el conjuro, los efectos de éste comienzan a ser visibles y se produce el cambio de clima en un área local, de 300 metros a la redonda. El conjurador puede efectuar el cambio de clima tal y como desee: puede producir lluvia, nieve, despejar las nubes, etcétera. Los cambios han de ser moderados —no puede hacer nevar en un desierto— y ser consecuentes con la estación y la climatología habitual de la zona. El conjuro se mantendrá activo mientras el lanzador mantenga la concentración, no pudiendo realizar ninguna otra acción. Los efectos del conjuro pueden variar, según la tabla, a elección del lanzador: Apacible: disipa el mal tiempo. Caluroso: reduce la humedad del ambiente; la velocidad de movimiento se reduce a la mitad. Frío: el barro y el agua se congelan; la velocidad de movimiento se reduce a la mitad. Viento fuerte: la velocidad de movimiento se reduce a la mitad, no es posible usar armas de proyectil con efectividad y se reduce la visibilidad a la mitad. Tornado: el lanzador puede dirigir el tornado, que se moverá a una velocidad de 140 metros por asalto, pudiendo incluso atacar con él como si se tratase de un elemental de aire de 12 DG. Niebla: la visibilidad se reduce hasta los 5 metros y la velocidad de movimiento a la mitad. Lluvia: penalizador -2 a los ataques de proyectil y velocidad de movimiento a la mitad. Nieve: la visibilidad se reduce hasta los 5 metros y la velocidad de movimiento a la mitad.",
  },
  {
    list: "mago", level: 6, name: "Convocar monstruos IV", range: "60 metros", duration: "5 asaltos + 1 asalto/nivel", src: 3618,
    description: "El conjuro funciona igual que Convocar monstruos I, con la diferencia que llama 1d6 monstruos de 4 dados de golpe.",
  },
  {
    list: "mago", level: 6, name: "Crear ilusión", range: "10 metros/nivel", duration: "Permanente", src: 3618,
    description:
      "El lanzador crea mediante este conjuro una ilusión, la ilusión parecerá completamente real, incluso emitirá sonidos, irradiará calor o frío y olerá como la criatura u objeto original. Cualquier criatura que vea la ilusión tendrá derecho a una tirada de salvación de conjuros, si la pasa sabrá que es una ilusión, en caso contrario creerá en lo que está viendo y actuará en consecuencia.",
  },
  {
    list: "mago", level: 6, name: "De la piedra a la carne", range: "40 metros", duration: "Permanente", src: 3618,
    description:
      "Cuando el conjurador lanza este hechizo, podrá devolver a una criatura petrificada a su estado natural. Cualquier criatura, independientemente de su tamaño, puede ser afectada por este conjuro. Asimismo puede usarse en modo inverso, es decir, para petrificar a una criatura. No obstante, para este caso, la víctima tendrá derecho a una tirada de salvación contra conjuros.",
  },
  {
    list: "mago", level: 6, name: "Reencarnación de Usher", range: "Contacto", duration: "Permanente", src: 3698,
    description:
      "Este conjuro permite al lanzador devolver la vida a una criatura humanoide que lleve muerta como mucho un día por nivel del lanzador antes de que se realice el conjuro. El hechizo hace que la esencia de la criatura sea transferida a otro cuerpo diferente del suyo. Una vez lanzado el conjuro, la nueva criatura aparece en 1d10 turnos, reencarnado según la siguiente tabla (tirada de d10): 1-3 enano, elfo o gnoll (1 enano, 2 elfo, 3 gnoll); 4-5 goblin o halfling (4 goblin, 5 halfling); 6 humano; 7 kobold; 8-10 orco, ogro o troll (8 orco, 9 ogro, 10 troll). La nueva criatura recordará su vida anterior, aunque sus características físicas serán las del antiguo sujeto, empero mantendrá su sabiduría e inteligencia originales. Por lo demás, será exactamente igual, es decir, un mago humano de nivel tres se transformará, por ejemplo, en un kobold mago de nivel 3, manteniendo sus habilidades y subiendo los siguientes niveles como si se tratara de un aventurero de su clase anterior.",
  },
  {
    list: "mago", level: 6, name: "Repulsión", range: "10 metros/nivel", duration: "1 asalto/2 niveles", src: 3707,
    description:
      "Este conjuro hace que todas las criaturas que estén en la dirección que decida el mago sean repelidas. Las criaturas dentro del área de efecto huirán a su máxima velocidad de movimiento durante un asalto. Cada asalto el mago podrá elegir una dirección distinta de la anterior, aunque este conjuro hace que el mago no pueda realizar ningún otro hechizo mientras mantenga la repulsión en uso. Este arcano no permite tirada de salvación para evitarlo excepto a las criaturas que tengan 3 o más dados de golpe que el lanzador.",
  },
  {
    list: "mago", level: 6, name: "Sombras", range: "30 metros", duration: "1 asalto/nivel", src: 3707,
    description:
      "Este conjuro convoca la ilusión de una sombra por nivel de lanzador. Las criaturas que puedan ver estas ilusiones tienen derecho a un tirada de salvación contra conjuros para no resultar embaucadas, si se supera, la víctima se percatará del engaño. Empero si fracasan, pensarán que son sombras de verdad y serán atacadas por ellas. Las ilusiones tienen las mismas características que una sombra estándar pero con la mitad de los puntos de golpe normales. Las sombras atacarán a las criaturas que crean en ellas causándoles daño real, también recibirán el daño preceptivo de las criaturas que se defiendan. Cada vez que una de las ilusiones se vea reducida a cero puntos de golpe, desaparecerá.",
  },
  {
    list: "mago", level: 6, name: "Sugestión de masas", range: "30 metros", duration: "4 horas + 1 hora/nivel", src: 3700,
    description:
      "Este conjuro funciona exactamente igual que el conjuro de nivel 3 de mago Sugestión, sólo que en lugar de afectar a una sola criatura, afecta a una criatura por nivel de lanzador dentro de un radio de 30 metros.",
  },
  {
    list: "mago", level: 6, name: "Transformación de Nébula", range: "0", duration: "1 asalto/nivel", src: 3703,
    description:
      "Este conjuro transforma el tamaño y la fuerza del mago, provocando que tenga un aspecto heroico, como si se tratara de un gran guerrero. Los puntos de golpe del mago se multiplican por tres, su categoría de armadura mejora en -6 y sus ataques serán como si los realizara un guerrero de su mismo nivel. Además gana un bonificador de +2 a las tiradas de ataque y daño, y puede usar cualquier arma que tenga a su alcance para atacar sin ningún tipo de restricción.",
  },
  {
    list: "mago", level: 6, name: "Visión verdadera", range: "Contacto", duration: "10 minutos/nivel", src: 3707,
    description:
      "Este conjuro permite al receptor ver todo lo que hay a su alrededor tal y como es realmente: verá las puertas y compartimentos secretos, las trampas ocultas, los objetos o criaturas invisibles o polimorfadas de alguna manera, las ilusiones, etc. Ante sus ojos todo lo que hay se muestra tal y como es, incluso puede atravesar la oscuridad mágica. El alcance de la visión es de 20 metros. Los elfos llaman a este poderoso y útil conjuro Los ojos de Valion.",
  },
  // ───────────── Mago/Elfo 7 (líneas 3707, 3730-3734) ─────────────
  {
    list: "mago", level: 7, name: "Atraer objeto", range: "Infinito", duration: "Instantáneo", src: 3707,
    description:
      "Este conjuro permite al mago teleportar un objeto, previamente designado, que se encuentre en otro lugar hasta su mano. El objeto ha de ser de como mucho cinco kilos de peso y del tamaño máximo de una espada. Este conjuro se lanza previamente primero sobre el objeto cuando el mago está en posesión de él, más tarde, si el mago precisara del mismo, vuelve a lanzar el conjuro y el objeto se materializará en su mano. Si en ese intervalo de tiempo el objeto ha sido cogido por otra criatura, y en el momento de la llamada está en posesión de la misma, el objeto no se teleportará a la mano del mago, aunque nuestro hechicero sabrá quién lo tiene y el lugar exacto en el que se encuentra.",
  },
  {
    list: "mago", level: 7, name: "Deseo limitado", range: "Ilimitado", duration: "Leer descripción", src: 3732,
    description:
      "Este conjuro permite al lanzador crear casi cualquier efecto que se le antoje. Por ejemplo, este conjuro permitiría al lanzador duplicar un conjuro de nivel 7º o inferior, o que un compañero tenga éxito automático en la siguiente tirada de ataque o tirada de salvación, disipar efectos nocivos de un hechizo ofensivo o defensivo y otras acciones similares en relevancia a las anteriormente citadas. También sería posible que, mediante su uso, el lanzador pudiera averiguar el funcionamiento de un mecanismo, resolver un acertijo, etc. Es aconsejable siempre que el Narrador no se extralimite a la hora de permitir que el poder de este conjuro rebase lo razonable.",
  },
  {
    list: "mago", level: 7, name: "Bola de fuego de explosión retardada", range: "30 metros + 5 metros por nivel", duration: "Leer descripción del conjuro", src: 3734,
    description:
      "Este conjuro es similar al de Bola de fuego, salvo que el daño se incrementa en un +1 para cada dado lanzado y el mago puede elegir el momento en que hará explosión la bola de fuego en un intervalo de cinco asaltos desde que el hechizo es lanzado.",
  },
  {
    list: "mago", level: 7, name: "Controlar muertos vivientes", range: "20 metros", duration: "3d4 asaltos + 1 asalto/nivel", src: 3734,
    description:
      "Este conjuro permite al mago controlar 1d6 muertos vivientes con los mismos o menos dados de golpe que el lanzador. Los muertos vivientes con más dados de golpe que el hechicero no pueden ser controlados. Todos los muertos vivientes con menos de cuatro dados de golpe son controlados automáticamente, aquellos con más de cuatro dados de golpe tienen derecho a una tirada de salvación contra conjuros para evitar ser controlados. Cuando el mago va a lanzar el conjuro elige un punto dentro del alcance del conjuro, a partir de ese punto el conjuro afectará a los primeros muertos vivientes que encuentre dentro de un radio de 30 metros, hasta el máximo de criaturas que se puedan controlar, comenzando primero por los muertos vivientes con menos dados de golpe.",
  },
  {
    list: "mago", level: 7, name: "Espada mágica de Talandar", range: "10 metros", duration: "1 asalto por nivel", src: 3734,
    description:
      "Gracias a este conjuro, el lanzador es capaz de crear una espada de la nada que brillará con un tenue resplandor azulado y que podrá manejar mentalmente a su antojo infligiendo 6d4 de daño siempre que logre golpear. La espada flotará mágicamente delante del hechicero y éste podrá atacar con ella como si se tratase de un guerrero con la mitad de sus niveles (es decir, si el mago tiene nivel 10, podrá atacar con este arma con la pericia de un guerrero de nivel 5). Esta espada encantada golpeará a muertos vivientes normalmente y a otras criaturas inmunes a las armas convencionales.",
  },
  // ───────────── Mago/Elfo 1-2 (tablas fundidas, líneas 2595-2597, 2846-2860, 2896-2900) ─────────────
  {
    list: "mago", level: 1, name: "Bola de nieve de Fistan", range: "20 metros/nivel", duration: "Instantáneo", src: 2595,
    description:
      "Este conjuro crea una bola de nieve mágica en la mano del lanzador, que puede ser arrojada de inmediato. La bola de nieve golpea automáticamente para causar 1d4 puntos de golpe, 1d6 de daño para criaturas basadas en fuego, como los elementales de fuego o mefits de fuego. La bola de nieve golpea tal y como lo hace el conjuro de Proyectil mágico. La bola de nieve de Fistan es considerada por muchos magos como una forma menor de Proyectil mágico, aunque tiene ventaja en el radio de acción a niveles superiores y puede ser dirigida contra un objeto además de contra una criatura.",
  },
  {
    list: "mago", level: 1, name: "Cerrar portal", range: "3 metros", duration: "2d6 turnos", src: 2595,
    description:
      "Este conjuro bloqueará mágicamente una puerta o similar, como si poseyera una cerradura u otro tipo de cerrojo. Un conjuro de Apertura o Disipar magia cancelará los efectos de Cerrar portal.",
  },
  {
    list: "mago", level: 1, name: "Ventriloquia", range: "20 metros", duration: "2 turnos", src: 2848,
    description:
      "Mediante este conjuro, el lanzador podrá cambiar el tono y timbre de su voz, o la de cualquier otro, así como provocar un sonido determinado que parezca provenir de un lugar elegido por el lanzador (detrás de una puerta, una estatua, un pozo, etcétera). El lanzador puede usar este conjuro con cualquier idioma que domine.",
  },
  {
    list: "mago", level: 2, name: "Cambio de aspecto", range: "Personal", duration: "1d4 horas + 1 asalto/nivel", src: 2838,
    description:
      "Mediante este conjuro, el mago puede alterar su aspecto, en forma y apariencia, los cambios incluyen toda la ropa y el equipo que el lanzador lleve puesto en ese momento. El cambio está limitado al 50% del tamaño del lanzador, y se puede transformar en cualquier criatura bípeda que conozca, pero nunca podrá transformarse en una criatura que no haya visto. Esta transformación no concede las características de la nueva forma adoptada y se mantienen la CA y las tiradas de ataque y salvación. Además, si la criatura no tiene manos, el mago no podrá lanzar hechizos debido a que no podrá ejecutar con las manos los movimientos necesarios para desencadenar la magia. Las únicas cualidades físicas de la criatura elegida de las que el mago se puede beneficiar, además de su aspecto, son las alas, que le permitirían volar a ½ del índice de movimiento de la criatura; y las branquias, que le permitirían respirar bajo el agua. El lanzador puede elegir terminar con el conjuro, antes de que este expire, y volver a su aspecto normal en cualquier momento.",
  },
  {
    list: "mago", level: 2, name: "Ceguera", range: "30 metros + 10 metros/nivel", duration: "Especial", src: 2858,
    description:
      "Cuando el mago lanza este conjuro sobre una criatura, ésta ha de realizar una tirada de salvación contra conjuros. Si fracasa quedará totalmente ciega y sufrirá un penalizador de -4 en sus tiradas de ataque, otorgando a su vez un +4 bonificador a las tiradas de ataque de sus oponentes.",
  },
  {
    list: "mago", level: 2, name: "Esfera llameante", range: "10 metros", duration: "1 asalto/nivel", src: 2900,
    description:
      "Este conjuro crea una bola de fuego dentro de su radio de alcance de 10 metros del lanzador. Una vez creada, el mago puede hacer rodar la bola de marras en la dirección que desee dentro del radio de alcance. Las criaturas que entren en contacto con la esfera sufren la pérdida de 2d6 puntos de golpe debido al fuego, aunque tienen derecho a una tirada de salvación contra conjuros para mitad de daño. Además, cualquier criatura que se encuentre a 1,5 metros de distancia de la esfera también sufre la pérdida de 1d6 PG (tirada de salvación de conjuros para mitad de daño).",
  },
  // ───────────── Mago/Elfo 6-7 (tablas fundidas, líneas 3576-3580, 3764-3774) ─────────────
  {
    list: "mago", level: 6, name: "Conjuro de muerte", range: "80 metros", duration: "1 asalto", src: 3578,
    description:
      "Este letal poder arcano matará instantáneamente a toda criatura de 8 DG o menos en un radio de veinte metros. El conjuro puede afectar a un total de 4d8 DG de monstruos que serán eliminados, a menos que superen una tirada de salvación contra conjuros para evitar sus mortales efectos.",
  },
  {
    list: "mago", level: 7, name: "Invertir gravedad", range: "5 metros/nivel", duration: "1 asalto/nivel", src: 3748,
    description:
      "Mediante este conjuro el mago invierte la gravedad en un cuadrado de diez metros de lado, esto provocará que las criaturas y objetos que se hallen dentro del cuadrado caigan hasta que alcancen algo sólido sufriendo el daño pertinente por caída. En caso de encontrarse a cielo abierto, las criaturas y objetos caerán hacia arriba hasta que expire el conjuro para volver a caer hacia abajo y sufrir igualmente el preceptivo daño por caída. Las criaturas tienen derecho a una tirada de salvación contra conjuros para lograr salir del cuadrado antes de comenzar a caer.",
  },
  {
    list: "mago", level: 7, name: "Palabra poderosa atontar", range: "3 metros por nivel del lanzador", duration: "Leer descripción del conjuro", src: 3764,
    description:
      "Gracias a este efecto arcano el lanzador podrá pronunciar una palabra que provocará un estado de estupor en una criatura de su elección que pasaría a considerarse atontada, tanto si la criatura es capaz de oír esta palabra o no. La duración del conjuro dependerá de la cantidad de puntos de golpe que tenga la criatura afectada. Criaturas con más de noventa puntos de golpe no resultarán afectadas por este conjuro. Duración según puntos de golpe: 30 o menos, 4d4 asaltos; 31-60, 2d4 asaltos; 61-90, 1d4 asaltos.",
  },
  {
    list: "mago", level: 7, name: "Jaula de fuerza", range: "10 metros cada 2 niveles", duration: "6 asaltos + 1 asalto/nivel", src: 3776,
    description:
      "El lanzador crea mediante este conjuro una jaula del tamaño de un cubo de cinco metros de lado, los barrotes de la jaula están separados 15 cm los unos de los otros y son invisibles. Cualquier criatura que se halle dentro del área seleccionada por el mago para crear el cubo quedará atrapada dentro de él, a menos que su tamaño le permita atravesar los barrotes. Las criaturas atrapadas podrán lanzar conjuros y armas de aliento a través de la jaula. La única forma de escapar de la jaula es esperar a que expire el conjuro o lanzar un Disipar magia sobre el cubo.",
  },  // ───────────── Clérigo 1 (líneas 4202-4214) ─────────────
  {
    list: "clerigo", level: 1, name: "Detectar magia", range: "30 metros", duration: "1 turno", src: 4206,
    description:
      "Una vez lanzado el conjuro, el clérigo detecta las radiaciones mágicas en un radio de treinta metros, además permite saber la intensidad de la magia (débil, media, fuerte o abrumadora). Es necesario que la magia esté a la vista, pues si el objeto que irradia magia estuviera detrás de una pared, en un cofre, etcétera, el lanzador no detectará ninguna radiación.",
  },
  {
    list: "clerigo", level: 1, name: "Cooperación", range: "Contacto", duration: "1 asalto", src: 4208,
    description:
      "Este conjuro permite mediante la unión de dos a cinco clérigos la realización de pruebas conjuntas de «expulsión de muertos vivientes», de esta forma se realizará una sola prueba de expulsión, como si se tratase de un solo clérigo con un nivel mayor. Este nivel será el equivalente al mayor nivel de los clérigos que cooperan para el conjuro, más un nivel por cada clérigo adicional que haya, es decir, si dos clérigos, uno de nivel cinco y otro de nivel dos, cooperan para realizar la prueba de expulsión, se realizará una sola prueba como si se tratase de un clérigo de nivel seis.",
  },
  {
    list: "clerigo", level: 1, name: "Crear agua", range: "30 metros", duration: "Permanente", src: 4212,
    description:
      "Gracias a este sortilegio sencillo, podemos crear hasta diez litros de agua pura por nivel del lanzador. El agua brotará del lugar designado por el lanzador dentro del alcance del conjuro. El agua así generada es potable. Este conjuro es reversible, y nos habilitará para corromper un máximo de diez litros de agua por nivel del lanzador.",
  },
  // ───────────── Clérigo 6 (línea 4947) ─────────────
  {
    list: "clerigo", level: 6, name: "Barrera de cuchillas", range: "10 metros", duration: "3 asaltos/nivel", src: 4947,
    description:
      "En el momento en que este conjuro es lanzado aparece un muro de cuchillas afiladas formando un círculo en torno a un punto designado por el lanzador. Cualquier criatura que intente atravesar la barrera de cuchillas sufrirá 8d8 de daño. El plano de rotación de las cuchillas será horizontal o vertical a elección del lanzador. Cualquier criatura que esté dentro de la barrera cuando la misma sea conjurada, puede realizar una tirada de salvación contra conjuros para no quedar atrapada. El tamaño de la barrera, a elección del conjurador, varía desde un metro cuadrado hasta seis metros cuadrados.",
  },
  {
    list: "clerigo", level: 6, name: "Hablar con los monstruos", range: "30 metros", duration: "2 asaltos/nivel", src: 4949,
    description: "Este conjuro permite al lanzador hablar con cualquier monstruo que tenga capacidad de comunicación, ya sea [texto incompleto: la continuación se perdió en el OCR de la fuente].",
  },
  // ───────────── Druida 3 (líneas 5484-5490) ─────────────
  {
    list: "druida", level: 3, name: "Caminar sobre llamas", range: "Contacto", duration: "1 asalto + 1 asalto/nivel", src: 5484,
    description:
      "Por medio de este conjuro, el lanzador dota a una o más criaturas del poder de resistir fuegos no mágicos con temperaturas de hasta mil grados (lo que les permite caminar sobre lava fundida). También confiere una bonificación de +2 a las tiradas de salvación contra fuego mágico y reduce el daño de tales fuegos a la mitad, aunque se falle la tirada de salvación. Por cada nivel de experiencia por encima del mínimo requerido para lanzar el conjuro (5), el sacerdote puede afectar a una criatura adicional. Este conjuro no es acumulativo con el de Resistir el fuego u otras protecciones similares.",
  },
  {
    list: "druida", level: 3, name: "Crecimiento de púas", range: "60 metros", duration: "2d4 minutos + 1 minuto/nivel", src: 5484,
    description:
      "Para lanzar este conjuro es necesario que haya vegetación en la zona y tiene efecto sobre un cuadrado de tres metros de lado por nivel del druida. Una vez lanzado, las raíces y hierbas que haya en suelo y paredes se convierten en una zona dura y llena de púas afiladas. Cualquier criatura que intente atravesar el área sufrirá 2d4 puntos de golpe por cada tres metros de avance, además, una vez sufrido el daño, la criatura realiza una tirada de salvación contra conjuros, si la falla ve su índice de movimiento reducido a la mitad, y así sucesivamente hasta que salga de la zona de púas. La zona afectada parece normal y únicamente puede ser detectada por un ladrón que busque trampas activamente o por un conjuro de Visión verdadera. Si se observa la zona bajo los efectos de un conjuro de Detectar magia la zona aparecerá como mágica. Si se lanza un Disipar magia los efectos del sortilegio se extinguen de inmediato.",
  },
  {
    list: "druida", level: 3, name: "Convocar animales III", range: "30 metros", duration: "2 asaltos + 1 asalto/nivel", src: 5486,
    description:
      "Este conjuro funciona igual que el conjuro de druida de nivel 1 Convocar animales I, con la diferencia de que los animales convocados pueden tener hasta seis dados de golpe.",
  },
  {
    list: "druida", level: 3, name: "Crecimiento vegetal", range: "160 metros", duration: "Permanente", src: 5486,
    description:
      "Este conjuro tiene dos usos diferentes a elección del lanzador: Puede hacer crecer la vegetación existente dentro del alcance del conjuro. Esta vegetación se enmaraña y entrelaza hasta formar una densa jungla, esto hace que las criaturas que quieran atravesar la zona vean limitados sus movimientos a la mitad de su velocidad normal. Para que se produzca este efecto es necesario que en la zona haya una vegetación con árboles y arbustos. El área de efecto es un cuadrado de seis metros de lado por nivel de lanzador. Permite al portador hacer que las cosechas, en un área cuadrada de 2,5 km, aumenten en 1d4 +1 x 10%. Este conjuro es muy apreciado en las comunidades agrícolas y en especial en lo que toca a la explotación de recursos naturales vegetales.",
  },
  {
    list: "druida", level: 3, name: "Crear comida y agua", range: "10 metros", duration: "Especial", src: 5488,
    description: "Este conjuro es igual al conjuro homónimo de clérigo de nivel 4 que aparece en este manual.",
  },
  // ───────────── Druida 7 (líneas 5962-5970) ─────────────
  {
    list: "druida", level: 7, name: "Nube incendiaria", range: "10 metros", duration: "4 asaltos", src: 5966,
    description:
      "El lanzador podrá crear una nebulosa de la que brotarán llamaradas. Este denso humo negruzco bloqueará la visión parcialmente en un área de 10 x 10 x 5 metros. Toda criatura dentro de la nube recibirá un daño equivalente al total de puntos de golpe del nivel del lanzador durante cada asalto que permanezca en el área de efecto del conjuro.",
  },
  {
    list: "druida", level: 7, name: "Terremoto", range: "40 metros", duration: "1 asalto", src: 5966,
    description: "Este conjuro funciona exactamente igual que el conjuro homónimo de clérigo de nivel 7.",
  },
  {
    list: "druida", level: 7, name: "Tormenta de venganza", range: "100 metros", duration: "10 asaltos", src: 5966,
    description:
      "Una vez lanzado el conjuro, se crea una enorme nube de cien metros de radio como máximo, de la que comienza a descargarse una terrible tormenta con rayos y truenos. Cualquier criatura que se encuentre debajo de la nube tendrá que realizar una tirada de salvación contra conjuros o quedará cegada durante 1d12 minutos. A partir de ese momento y en cada asalto la tormenta tendrá un efecto diferente, para ello es necesario que el druida se mantenga concentrado y no realice ninguna otra acción. En el segundo asalto caerá una lluvia ácida que causará 4d6 puntos de golpe a todas las criaturas que se hallen debajo de la nube; en el tercer asalto caerán seis rayos en los lugares que indique el druida, causando cada rayo 10d6 puntos de golpe, las criaturas afectadas por el rayo tienen derecho a una tirada de salvación para sufrir sólo mitad de daño, y así sucesivamente lluvia ácida y rayos hasta que expire el conjuro.",
  },
  {
    list: "druida", level: 7, name: "Rayo de sol", range: "10 metros/nivel", duration: "1d6 asaltos + 1", src: 5966,
    description: "Este conjuro funciona exactamente igual que el conjuro homónimo de clérigo de nivel 7 que se describe en este manual.",
  },
  {
    list: "druida", level: 7, name: "Regenerar", range: "Contacto", duration: "Permanente", src: 5966,
    description:
      "Este conjuro permite al druida regenerar los miembros amputados de la criatura tocada, la única condición para que el conjuro resulte efectivo es que la criatura permanezca con vida. Este conjuro es reversible y provoca que el miembro que toque el druida se marchite hasta morir, la criatura tocada tiene derecho a una tirada de salvación contra conjuro para evitar el efecto, si supera la tirada sufre 5d6 puntos de golpe pero el miembro tocado no se marchita.",
  },
  {
    list: "druida", level: 7, name: "Visión verdadera", range: "Contacto", duration: "1 asalto/nivel", src: 5968,
    description:
      "Este conjuro permite al receptor ver todas las cosas a su alrededor tal y como son realmente. Puede ver las puertas secretas, trampas, las cosas o criaturas invisibles, incluso el aura de las criaturas. Además permite ver el plano etéreo y el onírico. El alcance de la visión es de veinte metros.",
  },
  {
    list: "druida", level: 7, name: "Sanar", range: "Contacto", duration: "Permanente", src: 5968,
    description: "Este conjuro funciona exactamente igual que el conjuro homónimo de clérigo de nivel 6.",
  },
];
