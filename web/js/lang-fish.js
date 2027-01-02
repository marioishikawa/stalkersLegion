/*
 * Animals. Names are English | Portuguese | Spanish; made-up names that stay the
 * same are not listed. Descriptions go by a number made from the English text
 * (see hash in lang.js), so an edited description shows in English until redone.
 */
(function (SL) {
  'use strict';
  SL.LangNames = String.raw`
Ash Tuppy|Tuppy de Cinza|Tuppy de Ceniza
Fire Tuppy|Tuppy de Fogo|Tuppy de Fuego
Clownfish|Peixe-palhaço|Pez payaso
Goldfish|Peixe-dourado|Pez dorado
Whale Shark|Tubarão-baleia|Tiburón ballena
Ember Dart|Dardo de Brasa|Dardo de Brasa
Ash Wrasse|Bodião de Cinza|Lábrido de Ceniza
Slagback|Dorso de Escória|Lomo de Escoria
Magma Moth|Mariposa de Magma|Polilla de Magma
Sulphur Shard|Lasca de Enxofre|Astilla de Azufre
Cinder Eel|Enguia de Carvão|Anguila de Carbón
Smoulder Ray|Arraia Fumegante|Raya Humeante
Ash Ray|Arraia de Cinza|Raya de Ceniza
Ochre Fin|Barbatana Ocre|Aleta Ocre
Boilbubble|Bolha Fervente|Burbuja Hirviente
Isle Firefin|Barbatana de Fogo|Aleta de Fuego
Saffron Seahorse|Cavalo-marinho Açafrão|Caballito Azafrán
Lash Squid|Lula-Chicote|Calamar Látigo
Ember Octopus|Polvo de Brasa|Pulpo de Brasa
Basin Glow|Brilho da Bacia|Brillo de la Cuenca
Flaretail|Cauda de Chama|Cola de Llama
Dune Shrimp|Camarão das Dunas|Camarón de las Dunas
Bluehulk|Hulk Azul|Hulk Azul
Redhulk|Hulk Vermelho|Hulk Rojo
Sunhulk|Hulk do Sol|Hulk del Sol
Emberhulk|Hulk de Brasa|Hulk de Brasa
Ash Fish|Peixe de Cinza|Pez de Ceniza
Blaze Titan|Titã em Chamas|Titán en Llamas
Scorchweed Darter|Flecha da Alga Queimada|Flecha del Alga Quemada
Cinder Angel|Anjo de Carvão|Ángel de Carbón
Slag Grouper|Garoupa de Escória|Mero de Escoria
Ember Goby|Góbio de Brasa|Gobio de Brasa
Sulphur Puffer|Baiacu de Enxofre|Pez Globo de Azufre
Sulphur Glassfish|Peixe-vidro de Enxofre|Pez Cristal de Azufre
Ember Lantern|Lanterna de Brasa|Linterna de Brasa
Gloom Skate|Raia Sombria|Raya Sombría
Ochre Butterflyfish|Peixe-borboleta Ocre|Pez Mariposa Ocre
Ochre Boxfish|Peixe-cofre Ocre|Pez Cofre Ocre
Isle Leaper|Saltador da Ilha|Saltador de la Isla
Volcano Sunfish|Peixe-lua do Vulcão|Pez Luna del Volcán
Cinder Minnow|Piaba de Carvão|Pececillo de Carbón
Basin Ghost|Fantasma da Bacia|Fantasma de la Cuenca
Flare Ribbonfish|Peixe-fita de Chama|Pez Cinta de Llama
Magma Wrasse|Bodião de Magma|Lábrido de Magma
Lashtail|Cauda-Chicote|Cola Látigo
Saffron Butterflyfish|Peixe-borboleta Açafrão|Pez Mariposa Azafrán
Fire Fin|Nadadeira de Fogo|Aletas de Fuego
Ember Veilfish|Peixe-véu de Brasa|Pez Velo de Brasa
Ash Seahorse|Cavalo-marinho de Cinza|Caballito de Ceniza
Ember Squid|Lula de Brasa|Calamar de Brasa
Magma Clownfish|Peixe-palhaço de Magma|Pez Payaso de Magma
Cinder Moray|Moreia de Carvão|Morena de Carbón
Flame Shrimp|Camarão de Chama|Camarón de Llama
Ochre Grouper|Garoupa Ocre|Mero Ocre
Smoke Ray|Arraia de Fumaça|Raya de Humo
Burnt Barracuda|Barracuda Queimada|Barracuda Quemada
Ember Tetra|Tetra de Brasa|Tetra de Brasa
Pumice Fish|Peixe Pedra-pomes|Pez Pómez
Saffron Shrimp|Camarão Açafrão|Camarón Azafrán
Lash Pipefish|Peixe-cachimbo Chicote|Pez Pipa Látigo
Spark Puffer|Baiacu Faísca|Pez Globo Chispa
Scorch Lionfish|Peixe-leão Queimado|Pez León Quemado
Isle Parrotfish|Peixe-papagaio da Ilha|Pez Loro de la Isla
Flare Coin|Moeda de Chama|Moneda de Llama
Blub Lava Mouth|Blub Boca de Lava|Blub Boca de Lava
Lava Lizard|Lagarto de Lava|Lagarto de Lava
Komodo Lava Lizard Leviathan|Leviatã Komodo de Lava|Leviatán Komodo de Lava
Blazeye Komodo Leviathan|Leviatã Komodo Blazeye|Leviatán Komodo Blazeye
Scorchmaw Leviathan|Leviatã Scorchmaw|Leviatán Scorchmaw
Flarebell Leviathan|Leviatã Flarebell|Leviatán Flarebell
Sunsteed Leviathan|Leviatã Sunsteed|Leviatán Sunsteed
Red Glimmer|Glimmer Vermelho|Glimmer Rojo
Anglerfish|Peixe-pescador|Pez rape
Fin Fish|Peixe-Barbatana|Pez Aleta
Spotted Handfish|Peixe-mão Pintado|Pez Mano Moteado
Sphere Fish|Peixe-Esfera|Pez Esfera
Blue Sphere|Esfera Azul|Esfera Azul
Spotted Sphere|Esfera Pintada|Esfera Moteada
Glow Sphere|Esfera Brilhante|Esfera Brillante
Giant Sphere|Esfera Gigante|Esfera Gigante
Ember Sphere|Esfera de Brasa|Esfera de Brasa
Ash Sphere|Esfera de Cinza|Esfera de Ceniza
Bladefish|Peixe-Lâmina|Pez Cuchilla
Stick Fish|Peixe-Graveto|Pez Ramita
Claunch Fish|Peixe Claunch|Pez Claunch
Red Fish|Peixe Vermelho|Pez Rojo
Red Lobster|Lagosta Vermelha|Langosta Roja
Blue Lobster|Lagosta Azul|Langosta Azul
Yellow Lobster|Lagosta Amarela|Langosta Amarilla
Big Lobster|Lagosta Gigante|Langosta Gigante
Red Squid|Lula Vermelha|Calamar Rojo
Glass Squid|Lula de Vidro|Calamar de Cristal
Firefly Squid|Lula Vaga-lume|Calamar Luciérnaga
Octopus|Polvo|Pulpo
Blue-ringed Octopus|Polvo-de-anéis-azuis|Pulpo de anillos azules
Yellow Fish Elite|Peixe Amarelo de Elite|Pez Amarillo de Élite
Blue Fish|Peixe Azul|Pez Azul
Blue Longfish|Peixe-comprido Azul|Pez Largo Azul
Blue Fatfish|Peixe-gordo Azul|Pez Gordo Azul
Kelp Darter|Flecha das Algas|Flecha de las Algas
Spadefin|Barbatana-Pá|Aleta Pala
Plate Fish|Peixe-Prato|Pez Plato
Grass Nibbler|Belisca-Grama|Muerdepasto
Stingray|Arraia|Raya
Reef Porpoise|Boto do Recife|Marsopa de Arrecife
Green Turtle|Tartaruga Verde|Tortuga Verde
Blue Turtle|Tartaruga Azul|Tortuga Azul
Red Turtle|Tartaruga Vermelha|Tortuga Roja
Fatfish|Peixe-Gordo|Pez Gordo
Sand Seal|Foca da Areia|Foca de Arena
Glass Shrimp|Camarão de Vidro|Camarón de Cristal
Ember Shrimp|Camarão de Brasa|Camarón de Brasa
Bubble Clown|Palhaço de Bolhas|Payaso de Burbujas
Emberfin|Barbatana de Brasa|Aleta de Brasa
Coral Boxfish|Peixe-cofre de Coral|Pez Cofre de Coral
Cinder Puffer|Baiacu de Carvão|Pez Globo de Carbón
Elec Puffer|Baiacu Elétrico|Pez Globo Eléctrico
Slime Fish|Peixe-Gosma|Pez Baba
Puffer|Baiacu|Pez Globo
Ash Puffer|Baiacu de Cinza|Pez Globo de Ceniza
Red Puffer|Baiacu Vermelho|Pez Globo Rojo
Triangle Fish|Peixe-Triângulo|Pez Triángulo
Blue Triangle|Triângulo Azul|Triángulo Azul
Striped Triangle|Triângulo Listrado|Triángulo Rayado
Giant Triangle|Triângulo Gigante|Triángulo Gigante
Ember Triangle|Triângulo de Brasa|Triángulo de Brasa
Sulphur Triangle|Triângulo de Enxofre|Triángulo de Azufre
Zebra Fish|Peixe-Zebra|Pez Cebra
Ash Zebra Fish|Peixe-Zebra de Cinza|Pez Cebra de Ceniza
Rock Fish|Peixe-Rocha|Pez Roca
Round Stone|Pedra Redonda|Piedra Redonda
Fast Fish|Peixe Veloz|Pez Veloz
Hot Fish|Peixe Quente|Pez Caliente
Lava Jaw Eel|Enguia Boca-de-Lava|Anguila Boca de Lava
Manta Frog|Manta-Sapo|Manta Rana
Big Fin Fast Fish|Peixe Veloz de Vela|Pez Veloz de Vela
Ash Fin Fast Fish|Peixe Veloz de Cinza|Pez Veloz de Ceniza
Ash Mouth Eel|Enguia Boca-de-Cinza|Anguila Boca de Ceniza
Stone Gulper|Engole-Pedra|Tragapiedras
Cobblejaw|Queixo de Pedra|Quijada de Piedra
Rift Skate|Raia da Fenda|Raya de la Grieta
Snake Fish|Peixe-Cobra|Pez Serpiente
Coral Fish|Peixe-Coral|Pez Coral
Lacefish|Peixe-Renda|Pez Encaje
Polyp Fish|Peixe-Pólipo|Pez Pólipo
Deep Grazer|Pastador do Fundo|Pastador del Fondo
Thicket Eel|Enguia do Coral|Anguila del Coral
Smokerfin|Barbatana de Fumaça|Aleta de Humo
Ash Skate|Raia de Cinza|Raya Cenicienta
Vent Shrimp|Camarão das Fontes|Camarón de las Fumarolas
Goldfin|Barbatana de Ouro|Aleta de Oro
Prism Diamondfish|Peixe-Diamante Prisma|Pez Diamante Prisma
Crystal Krill|Krill de Cristal|Krill de Cristal
Silverscale|Escama de Prata|Escama de Plata
Diamond Fish Leviathan|Leviatã Peixe-Diamante|Leviatán Pez Diamante
Lanternjaw|Boca-Lanterna|Boca Linterna
Trench Dart|Dardo da Fossa|Dardo de la Fosa
Abyss Ribbon|Fita do Abismo|Cinta del Abismo
Crownfin|Barbatana-Coroa|Aleta Corona
Snowfleck|Floquinho|Copito
Ghost Bell|Sino Fantasma|Campana Fantasma
Blue Drifter|Errante Azul|Errante Azul
Shark|Tubarão|Tiburón
Megalodon Leviathan|Leviatã Megalodonte|Leviatán Megalodón
Elite Stalker|Stalker de Elite|Stalker de Élite
Black Eye|Olho-Negro|Ojo Negro
Elite Black Eye|Olho-Negro de Elite|Ojo Negro de Élite
White Eye|Olho-Branco|Ojo Blanco
White Eye Leviathan|Leviatã Olho-Branco|Leviatán Ojo Blanco
Spiderfish|Peixe-Aranha|Pez Araña
Wormstalker Leviathan|Leviatã Wormstalker|Leviatán Wormstalker
Lavaback Tempiathan|Tempiatã Dorso-de-Lava|Tempiatán Lomo de Lava
Lavaback|Dorso-de-Lava|Lomo de Lava
Greenback Tempiathan|Tempiatã Dorso-Verde|Tempiatán Lomo Verde
Greenback|Dorso-Verde|Lomo Verde
Frostback Tempiathan|Tempiatã Dorso-de-Gelo|Tempiatán Lomo Helado
Frostback|Dorso-de-Gelo|Lomo Helado
Stalker Leviathan|Leviatã Stalker|Leviatán Stalker
Frondfish|Peixe-Folha|Pez Hoja
Weaverfish|Peixe-Tecelão|Pez Tejedor
Glow Leviathan|Leviatã Brilhante|Leviatán Brillante
Walkingcarni Leviathan|Leviatã Walkingcarni|Leviatán Walkingcarni
Starfishten|Estrelaten|Estrellaten
Stilt Crab|Caranguejo Pernalta|Cangrejo Zancudo
Sun Jelly Leviathan|Leviatã Água-Viva do Sol|Leviatán Medusa del Sol
Moon Jelly|Água-viva Lua|Medusa Luna
Rose Jelly|Água-viva Rosa|Medusa Rosa
Amber Jelly|Água-viva Âmbar|Medusa Ámbar
Violet Jelly|Água-viva Violeta|Medusa Violeta
Rainbow Jelly|Água-viva Arco-íris|Medusa Arcoíris
Golden Seahorse|Cavalo-marinho Dourado|Caballito Dorado
Pygmy Seahorse|Cavalo-marinho Pigmeu|Caballito Pigmeo
Big-belly Seahorse|Cavalo-marinho Barrigudo|Caballito Panzón
Seahorse Leviathan|Leviatã Cavalo-Marinho|Leviatán Caballito
Scrap Crab|Caranguejo-Sucata|Cangrejo Chatarra
Kelper Leviathan|Leviatã Kelper|Leviatán Kelper
Bonded Stalker|Stalker Amigo|Stalker Amigo
Red Puff Leviathan|Leviatã Red Puff|Leviatán Red Puff
Glasswhale Leviathan|Leviatã Glasswhale|Leviatán Glasswhale
Rustwhale Leviathan|Leviatã Rustwhale|Leviatán Rustwhale
Blue Fin Orca|Orca Barbatana-Azul|Orca Aleta Azul
White Sea Lion|Leão-marinho Branco|León Marino Blanco
White Otter|Lontra Branca|Nutria Blanca
Blue Eye|Olho-Azul|Ojo Azul
Blue Eye Leviathan|Leviatã Olho-Azul|Leviatán Ojo Azul
Glimmer Fur|Glimmer Peludo|Glimmer Peludo
Snow Puff|Baiacu de Neve|Globo de Nieve
Ice Cod|Bacalhau do Gelo|Bacalao de Hielo
Snow Herring|Arenque da Neve|Arenque de Nieve
Frost Minnow|Piaba de Gelo|Pececillo Helado
Ice Flounder|Linguado do Gelo|Lenguado de Hielo
Blue Char|Truta Azul|Trucha Azul
Polar Krill|Krill Polar|Krill Polar
Glacierfish|Peixe-Geleira|Pez Glaciar
Aurora Jelly|Água-viva Aurora|Medusa Aurora
Icicle Squid|Lula de Gelo|Calamar Carámbano
Frost Seahorse|Cavalo-marinho de Gelo|Caballito Helado
Penguin Fish|Peixe-Pinguim|Pez Pingüino
Frost Angler|Pescador de Gelo|Rape Helado
Crystal Ray|Arraia de Cristal|Raya de Cristal
Rime Moray|Moreia de Geada|Morena de Escarcha
Aurora Tetra|Tetra Aurora|Tetra Aurora
Ice Fang|Presa de Gelo|Colmillo de Hielo
Snowcap Octopus|Polvo da Neve|Pulpo Nevado
Tusk Dart|Dardo de Chifre|Dardo de Cuerno
White Shell Turtle|Tartaruga de Casco Branco|Tortuga de Caparazón Blanco
Blue Slime Leviathan|Leviatã Gosma Azul|Leviatán Baba Azul
Rime Butterflyfish|Peixe-borboleta de Geada|Pez Mariposa de Escarcha
Snow Clownfish|Peixe-palhaço da Neve|Pez Payaso de Nieve
Frost Lionfish|Peixe-leão de Gelo|Pez León Helado
Steam Goby|Góbio do Vapor|Gobio de Vapor
Iceberg Grouper|Garoupa do Iceberg|Mero del Iceberg
Glacier Sturgeon|Esturjão da Geleira|Esturión del Glaciar
Ghost Pike|Lúcio Fantasma|Lucio Fantasma
Snowflake Fish|Peixe Floco de Neve|Pez Copo de Nieve
Prism Shard|Lasca de Prisma|Astilla Prisma
Ice Mola|Peixe-lua do Gelo|Pez Luna de Hielo
Frost Hatchetfish|Peixe-machado de Gelo|Pez Hacha Helado
Icicle Needlefish|Peixe-agulha de Gelo|Pez Aguja Carámbano
Frost Ribbon|Fita de Gelo|Cinta Helada
Aurora Wrasse|Bodião Aurora|Lábrido Aurora
Iceberg Boxfish|Peixe-cofre do Iceberg|Pez Cofre del Iceberg
Frost Barracuda|Barracuda de Gelo|Barracuda Helada
Frost Goggle|Zoiudo do Gelo|Ojón Helado
Wool Grouper|Garoupa de Lã|Mero de Lana
Ice Lantern|Lanterna de Gelo|Linterna de Hielo
Ice Sprat|Sardinha do Gelo|Espadín de Hielo
Mint Tang|Cirurgião Menta|Cirujano Menta
Glacier Eel|Enguia da Geleira|Anguila del Glaciar
Snow Owlfish|Peixe-coruja da Neve|Pez Búho de Nieve
Rime Kraken|Kraken de Geada|Kraken de Escarcha
Icefang Leviathan|Leviatã Presa-de-Gelo|Leviatán Colmillo de Hielo
Frost Parrotfish|Peixe-papagaio de Gelo|Pez Loro Helado
Aurora Ribbon|Fita Aurora|Cinta Aurora
Snow Dart|Dardo de Neve|Dardo de Nieve
Rime Diamondfish|Peixe-Diamante de Geada|Pez Diamante de Escarcha
Frost Moray|Moreia de Gelo|Morena Helada
Snow Skate|Raia da Neve|Raya de Nieve
Ice Quillfish|Peixe-Espinho de Gelo|Pez Púa de Hielo
Polar Cod|Bacalhau Polar|Bacalao Polar
Steam Shrimp|Camarão do Vapor|Camarón de Vapor
Cinderfish|Peixe de Carvão|Pez de Carbón
Steam Pomfret|Pampo do Vapor|Palometa de Vapor
Icicle Tang|Cirurgião de Gelo|Cirujano Carámbano
Basin Puffer|Baiacu da Bacia|Pez Globo de la Cuenca
Glacier Bream|Pargo da Geleira|Besugo del Glaciar
Crystal Goby|Góbio de Cristal|Gobio de Cristal
Pale Pike|Lúcio Pálido|Lucio Pálido
Snow Butterflyfish|Peixe-borboleta da Neve|Pez Mariposa de Nieve
Frost Glimmer|Glimmer de Gelo|Glimmer Helado
Kettle Crab|Caranguejo-Chaleira|Cangrejo Tetera
Soot Tetra|Tetra de Fuligem|Tetra de Hollín
Basin Halibut|Halibute da Bacia|Halibut de la Cuenca
Frost Snapper|Vermelho de Gelo|Pargo Helado
Isle Pipefish|Peixe-cachimbo da Ilha|Pez Pipa de la Isla
Penguin Sprat|Sardinha de Pinguim|Espadín de Pingüino
Pale Lanternfish|Peixe-lanterna Pálido|Pez Linterna Pálido
Icewing Flyingfish|Peixe-voador Asa de Gelo|Pez Volador Ala de Hielo
Snow Mullet|Tainha da Neve|Lisa de Nieve
Frost Boxfish|Peixe-cofre de Gelo|Pez Cofre Helado
Glacier Skate|Raia da Geleira|Raya del Glaciar
Aurora Seahorse|Cavalo-marinho Aurora|Caballito Aurora
Frost Killifish|Killi de Gelo|Killi Helado
Polar Firefly Squid|Lula Vaga-lume Polar|Calamar Luciérnaga Polar
Snow Moth Fish|Peixe-Mariposa da Neve|Pez Polilla de Nieve
Gigantaur Purpleback Leviathan|Leviatã Gigantaur Dorso-Roxo|Leviatán Gigantaur Lomo Morado
Magmawalker|Andarilho de Magma|Caminante de Magma
Thaw Glimmer|Glimmer do Degelo|Glimmer del Deshielo
Cinderfrost|Carvão-Gelo|Carbohielo
Twinflame Seahorse|Cavalo-marinho Duas Chamas|Caballito Dos Llamas
Steamfrost Skate|Raia Vapor-e-Gelo|Raya Vapor y Hielo
Three-World Tetra|Tetra Três Mundos|Tetra Tres Mundos
Purpleback Sprat|Sardinha Dorso-Roxo|Espadín Lomo Morado
Prism Pomfret|Pampo Prisma|Palometa Prisma
Dusk Dartfish|Peixe-dardo do Anoitecer|Pez Dardo del Ocaso
Twilight Squid|Lula do Crepúsculo|Calamar del Crepúsculo
Sunshell Boxfish|Peixe-cofre do Sol|Pez Cofre del Sol
Glass Needlefish|Peixe-agulha de Vidro|Pez Aguja de Cristal
Frostfire Shrimp|Camarão Fogo-e-Gelo|Camarón Fuego y Hielo
Ash Ribbon Eel|Enguia-fita de Cinza|Anguila Cinta de Ceniza
Mossgill Bream|Pargo Musgo|Besugo Musgo
Starspeck Grouper|Garoupa Estrelada|Mero Estrellado
Duskfin Mackerel|Cavala do Anoitecer|Caballa del Ocaso
Rose Puffer|Baiacu Rosa|Pez Globo Rosa
Last Lanternfish|Último Peixe-lanterna|Último Pez Linterna
Garden Wrasse|Bodião do Jardim|Lábrido del Jardín
Atlantic Cod|Bacalhau do Atlântico|Bacalao del Atlántico
Mackerel|Cavala|Caballa
Sardine|Sardinha|Sardina
Sergeant Major|Peixe-sargento|Pez sargento
Blue Tang|Cirurgião-patela|Cirujano Azul
Parrotfish|Peixe-papagaio|Pez loro
Flounder|Linguado|Lenguado
Lionfish|Peixe-leão|Pez león
Green Moray|Moreia Verde|Morena Verde
Sea Bream|Pargo|Besugo
Yellow Tang|Cirurgião Amarelo|Cirujano Amarillo
Spotted Seahorse|Cavalo-marinho Pintado|Caballito Moteado
Manta Ray|Arraia-manta|Mantarraya
Ash Sardine|Sardinha de Cinza|Sardina de Ceniza
Magma Tang|Cirurgião de Magma|Cirujano de Magma
Sulphur Goby|Góbio de Enxofre|Gobio de Azufre
Scorch Ray|Arraia Queimada|Raya Quemada
Cinder Seahorse|Cavalo-marinho de Carvão|Caballito de Carbón
Flare Barracuda|Barracuda de Chama|Barracuda de Llama
Ember Boxfish|Peixe-cofre de Brasa|Pez Cofre de Brasa
Lava Moray|Moreia de Lava|Morena de Lava
Smoke Squid|Lula de Fumaça|Calamar de Humo
Sun Wrasse|Bodião do Sol|Lábrido del Sol
Arctic Char|Truta do Ártico|Trucha Ártica
Frost Sardine|Sardinha de Gelo|Sardina Helada
Snowflake Ray|Arraia Floco de Neve|Raya Copo de Nieve
Glacier Tang|Cirurgião da Geleira|Cirujano del Glaciar
Ice Moray|Moreia do Gelo|Morena de Hielo
Rime Seahorse|Cavalo-marinho de Geada|Caballito de Escarcha
Northern Lights Wrasse|Bodião Luzes do Norte|Lábrido Luces del Norte
Polar Lanternfish|Peixe-lanterna Polar|Pez Linterna Polar
Banded Cod|Bacalhau Listrado|Bacalao Rayado
Rainbow Sardine|Sardinha Arco-íris|Sardina Arcoíris
Violet Ray|Arraia Violeta|Raya Violeta
Emberfrost Tang|Cirurgião Brasa-e-Gelo|Cirujano Brasa y Hielo
Border Wrasse|Bodião da Fronteira|Lábrido de la Frontera
Stormcloud Moray|Moreia Tempestade|Morena Tormenta
Patchwork Seahorse|Cavalo-marinho de Retalhos|Caballito de Parches
Prism Squid|Lula Prisma|Calamar Prisma
Glowbox|Caixa-Luz|Cajaluz
Twinfang Barracuda|Barracuda Duas-Presas|Barracuda Dos Colmillos
Star Flounder|Linguado Estrela|Lenguado Estrella
Dusk Manta|Manta do Anoitecer|Manta del Ocaso
Blue Whale|Baleia-azul|Ballena azul
Sperm Whale|Cachalote|Cachalote
Cinderjaw Leviathan|Leviatã Boca-de-Carvão|Leviatán Boca de Carbón
Glacierjaw Leviathan|Leviatã Boca-de-Geleira|Leviatán Boca de Glaciar
Emberfrost Leviathan|Leviatã Brasa-e-Gelo|Leviatán Brasa y Hielo
Prismback Leviathan|Leviatã Dorso-Prisma|Leviatán Lomo Prisma
Rust Goby|Góbio de Ferrugem|Gobio de Óxido
Boltfish|Peixe-Raio|Pez Rayo
Kelp Bream|Pargo das Algas|Besugo de las Algas
Copper Puffer|Baiacu de Cobre|Pez Globo de Cobre
Wreck Ray|Arraia do Naufrágio|Raya del Naufragio
Scrap Seahorse|Cavalo-marinho de Sucata|Caballito de Chatarra
Crystal Squid|Lula de Cristal|Calamar Cristalino
Lampjaw|Boca-Lâmpada|Boca Lámpara
Glowcoal|Brasinha|Brasita
Cinder Puff|Bufo de Carvão|Bufo de Carbón
Flame Angelfish|Peixe-anjo de Chama|Pez Ángel de Llama
Soot Ray|Arraia de Fuligem|Raya de Hollín
Sulphur Shrimp|Camarão de Enxofre|Camarón de Azufre
Ember Needlefish|Peixe-agulha de Brasa|Pez Aguja de Brasa
Smoke Seahorse|Cavalo-marinho de Fumaça|Caballito de Humo
Lava Grouper|Garoupa de Lava|Mero de Lava
Snow Goby|Góbio da Neve|Gobio de Nieve
Icicle Eel|Enguia de Gelo|Anguila Carámbano
Frost Angelfish|Peixe-anjo de Gelo|Pez Ángel Helado
Blizzard Bream|Pargo da Nevasca|Besugo de la Ventisca
Glacier Puffer|Baiacu da Geleira|Pez Globo del Glaciar
Frost Shrimp|Camarão de Gelo|Camarón Helado
Aurora Needlefish|Peixe-agulha Aurora|Pez Aguja Aurora
Polar Grouper|Garoupa Polar|Mero Polar
Picasso Triggerfish|Peixe-porco Picasso|Pez Ballesta Picasso
Herring|Arenque|Arenque
Pufferfish|Peixe-balão|Pez globo común
Queen Angelfish|Peixe-anjo-rainha|Pez ángel reina
Southern Stingray|Arraia-prego|Raya látigo
Wrasse Cleaner|Bodião-limpador|Lábrido limpiador
Swordfish|Peixe-espada|Pez espada
Triple Tang|Cirurgião Triplo|Cirujano Triple
Twilight Goby|Góbio do Crepúsculo|Gobio del Crepúsculo
Steamwing|Asa de Vapor|Ala de Vapor
Mosaic Ray|Arraia Mosaico|Raya Mosaico
Borealis Eel|Enguia Boreal|Anguila Boreal
Cinder Goldfish|Peixe-dourado de Carvão|Pez Dorado de Carbón
Icefire Grouper|Garoupa Fogo-e-Gelo|Mero Fuego y Hielo
Prism Shrimp|Camarão Prisma|Camarón Prisma
Tin Crab|Caranguejo-Lata|Cangrejo Lata
Rust Octopus|Polvo de Ferrugem|Pulpo de Óxido
Kelp Turtle|Tartaruga das Algas|Tortuga de las Algas
Needle Squid|Lula-Agulha|Calamar Aguja
Magma Crab|Caranguejo de Magma|Cangrejo de Magma
Ash Octopus|Polvo de Cinza|Pulpo de Ceniza
Ember Turtle|Tartaruga de Brasa|Tortuga de Brasa
Flare Squid|Lula de Chama|Calamar de Llama
Hermit Crab|Caranguejo-eremita|Cangrejo ermitaño
Common Octopus|Polvo-comum|Pulpo común
Loggerhead Turtle|Tartaruga-cabeçuda|Tortuga boba
Reef Squid|Lula do Recife|Calamar de arrecife
Ice Crab|Caranguejo do Gelo|Cangrejo de Hielo
Frost Octopus|Polvo de Gelo|Pulpo Helado
Snow Turtle|Tartaruga da Neve|Tortuga de Nieve
Glacier Squid|Lula da Geleira|Calamar del Glaciar
Border Crab|Caranguejo da Fronteira|Cangrejo de la Frontera
Twilight Octopus|Polvo do Crepúsculo|Pulpo del Crepúsculo
Prism Turtle|Tartaruga Prisma|Tortuga Prisma
Emberfrost Squid|Lula Brasa-e-Gelo|Calamar Brasa y Hielo
Volt Puffer|Baiacu Volt|Pez Globo Volt
Scrap Mimic|Mímico de Sucata|Mímico de Chatarra
Bubble Gunner|Atira-Bolhas|Tiraburbujas
Ash Mimic|Mímico de Cinza|Mímico de Ceniza
Brimstone Puff|Baiacu Tóxico|Globo Tóxico
Ember Lurker|Espreitador de Brasa|Acechador de Brasa
Stonefish|Peixe-pedra|Pez piedra
Porcupinefish|Baiacu-de-espinho|Pez erizo
Archerfish|Peixe-arqueiro|Pez arquero
Aurora Flicker|Pisca-Aurora|Parpadeo Aurora
Ice Mimic|Mímico de Gelo|Mímico de Hielo
Snowflick|Risco de Neve|Ráfaga de Nieve
Pinchback|Beliscador|Pellizcador
Prism Zapper|Choque Prisma|Chispa Prisma
Scaldfin|Barbatana Escaldante|Aleta Ardiente
Void Lurker|Espreitador do Vazio|Acechador del Vacío
Tongue Ray|Arraia-Língua|Raya Lengua
Snowballer|Bola de Neve|Bola de Nieve
Bubble Taxi|Táxi-Bolha|Taxi Burbuja
Flying Fish|Peixe-voador|Pez volador
Rustwing Flyer|Voador Asa de Ferrugem|Volador Ala de Óxido
Emberwing Flyer|Voador Asa de Brasa|Volador Ala de Brasa
Frostwing Flyer|Voador Asa de Gelo|Volador Ala Helada
Prism Flyer|Voador Prisma|Volador Prisma
Sailfish|Peixe-vela|Pez vela
Bolt Sailfin|Vela de Raio|Vela de Rayo
Eclipse Sailfin|Vela Eclipse|Vela Eclipse
Magma Sailfin|Vela de Magma|Vela de Magma
Cinder Betta|Betta de Carvão|Betta de Carbón
Starveil|Véu de Estrelas|Velo de Estrellas
Frostveil|Véu de Gelo|Velo Helado
Gear Lionfish|Peixe-leão Engrenagem|Pez León Engranaje
Icefan Angel|Anjo Leque de Gelo|Ángel Abanico de Hielo
Catfish|Bagre|Bagre
Bolt Whiskerfish|Bagre de Ferro|Bagre de Hierro
Lava Whiskerfish|Bagre de Lava|Bagre de Lava
Frost Whiskerfish|Bagre de Gelo|Bagre Helado
Void Whiskerfish|Bagre do Vazio|Bagre del Vacío
Bannerfish|Peixe-bandeira|Pez bandera
Scrap Bannerfish|Peixe-bandeira de Sucata|Pez Bandera de Chatarra
Ember Bannerfish|Peixe-bandeira de Brasa|Pez Bandera de Brasa
Ice Bannerfish|Peixe-bandeira do Gelo|Pez Bandera de Hielo
Twin-Sun Bannerfish|Peixe-bandeira Dois Sóis|Pez Bandera Dos Soles
Oarfish|Peixe-remo|Pez remo
Rust Oarfish|Peixe-remo de Ferrugem|Pez Remo de Óxido
Flare Oarfish|Peixe-remo de Chama|Pez Remo de Llama
Glacier Oarfish|Peixe-remo da Geleira|Pez Remo del Glaciar
Aurora Oarfish|Peixe-remo Aurora|Pez Remo Aurora
Mandarin Fish|Peixe-mandarim|Pez mandarín
Whisker Lamp|Bagre-Lâmpada|Bagre Lámpara
Silk Bannerfish|Peixe-bandeira de Seda|Pez Bandera de Seda
Moorish Idol|Ídolo-mourisco|Ídolo moro
Moonfish|Peixe-lua|Pez luna
Stargazer|Mira-céu|Miracielo
Thunder Oarfish|Peixe-remo Trovão|Pez Remo Trueno
Spikecrest|Crista de Espinhos|Cresta de Púas
Voltwing|Asa Volt|Ala Volt
Mirrorfin Flyer|Voador Espelho|Volador Espejo
Puffveil|Baiacu de Véu|Globo de Velo
Tiger Betta|Betta Tigre|Betta Tigre
Glass Bannerfish|Peixe-bandeira de Vidro|Pez Bandera de Cristal
Ruby Veil|Véu Rubi|Velo Rubí
Scrap Stargazer|Mira-céu de Sucata|Miracielo de Chatarra
Frost Bannerwhisker|Bigode-bandeira de Gelo|Bigote Bandera Helado
Longhorn Cowfish|Peixe-vaca|Pez vaca
Unicornfish|Peixe-unicórnio|Pez unicornio
Sea Robin|Cabrinha|Rubio de mar
Frogfish|Peixe-sapo|Pez sapo
Batfish|Peixe-morcego|Pez murciélago
Discus|Acará-disco|Pez disco
Harlequin Sweetlips|Beiçudo Arlequim|Labios Dulces Arlequín
Rust Grouper|Garoupa de Ferrugem|Mero de Óxido
Ember Wrasse|Bodião de Brasa|Lábrido de Brasa
Frost Goby|Góbio de Gelo|Gobio Helado
Frost Hogfish|Peixe-porco de Gelo|Pez Cerdo Helado
Void Hatchetfish|Peixe-machado do Vazio|Pez Hacha del Vacío
Star Blenny|Blênio Estrela|Blenio Estrella
Scrap Tilefish|Peixe-toca de Sucata|Pez Madriguera de Chatarra
Blue Penguin|Pinguim Azul|Pingüino Azul
Black Penguin|Pinguim Preto|Pingüino Negro
Black Fish|Peixe Preto|Pez Negro
Fluff Fish|Peixe Fofo|Pez Peluche
Red Rustjaw|Rustjaw Vermelho|Rustjaw Rojo
White Fur Rustjaw|Rustjaw de Pelo Branco|Rustjaw de Pelo Blanco
`;
  SL.LangNotes = String.raw`
1qddy4r|Pequeno, rápido e brilhante. O primeiro peixe que todo mundo vê.|Pequeño, rápido y brillante. El primer pez que todos ven.
1q6ia4v|Um peixinho verde-claro com uma cauda rosa enorme que brilha um pouco.|Un pececito verde claro con una cola rosa enorme que brilla un poco.
9ipxib|Corpinho prateado e uma cauda laranja maior que ele. Nada devagar porque ela pesa.|Cuerpecito plateado y una cola naranja más grande que él. Nada lento porque le pesa.
1dapo5a|Cinza, de olhos laranja, com uma cauda que parece fumaça.|Gris, de ojos naranjas, con una cola que parece humo.
l2rypf|Parece pegar fogo: corpo amarelo e cauda que brilha como chama.|Parece en llamas: cuerpo amarillo y una cola que brilla como fuego.
ddeslx|Azul e louco por bolhas. Chegue perto e ele atira em você. Não dói nada.|Azul y loco por las burbujas. Acércate y te dispara. No duele nada.
3z8p6p|Laranja com três faixas brancas. Pequeno, corajoso e famoso.|Naranja con tres franjas blancas. Pequeño, valiente y famoso.
1u7rnmf|Dourado e redondo. Alguém soltou o seu, e agora há muitos.|Dorado y redondo. Alguien soltó el suyo, y ahora hay muchos.
h0aa5f|Um tubarão-tapete: chato e manchado como o fundo. Você passa por cima sem ver.|Un tiburón alfombra: plano y manchado como el fondo. Pasas por encima sin verlo.
1f5oxbb|O maior peixe do mar: doze metros, azul com pintas brancas. Muito manso. O pescador quer um escaneado.|El pez más grande del mar: doce metros, azul con manchas blancas. Muy manso. El pescador quiere uno escaneado.
1x9liz3|Fino e laranja, com a ponta do nariz brilhando. Nada em linha reta.|Fino y naranja, con la punta de la nariz brillante. Nada en línea recta.
zxvpdm|Chato e redondo, cor de cinza, com a borda das nadadeiras vermelha.|Plano y redondo, color ceniza, con el borde de las aletas rojo.
r8opg8|Blindado como lava fria, preto com rachaduras laranja. Lento e pesado.|Blindado como lava fría, negro con grietas naranjas. Lento y pesado.
rdy9ch|Nadadeiras largas como asas. Voa sobre o recife como uma mariposa.|Aletas anchas como alas. Vuela sobre el arrecife como una polilla.
3y17wi|Amarelo e quase transparente, pontudo dos dois lados. Vive entre os cristais.|Amarillo y casi transparente, puntiagudo por ambos lados. Vive entre cristales.
1ezkslw|Uma enguia preta com uma linha de brasas nas costas.|Una anguila negra con una línea de brasas en el lomo.
qf8uv|Só boca e uma isca vermelha. Parece mais uma brasa, até se mexer.|Pura boca y un señuelo rojo. Parece otra brasa, hasta que se mueve.
168435q|Uma arraia larga e escura, com as bordas brilhando laranja.|Una raya ancha y oscura, con los bordes brillando naranja.
abq9bd|Uma arraia cinza de cauda fina. Parada, some nas cinzas. Inofensiva.|Una raya gris de cola fina. Quieta, desaparece en la ceniza. Inofensiva.
ng35za|Um peixe marrom-amarelado comum, em cardumes grandes. O mais sem graça de Vireth.|Un pez pardo amarillento común, en grandes cardúmenes. El más soso de Vireth.
erghe|Uma bola vermelha que sobe e desce na água quente das chaminés.|Una bola roja que sube y baja en el agua caliente de las chimeneas.
a9t2fd|Listras vermelhas e douradas, rápido e por toda a ilha do vulcão.|Rayas rojas y doradas, rápido y por toda la isla del volcán.
jassxp|Um cavalo-marinho amarelo com anéis vermelhos na cauda.|Un caballito amarillo con anillos rojos en la cola.
69wlqb|Uma lula laranja com um tentáculo duas vezes maior que ela. Caça em grupo.|Un calamar naranja con un tentáculo del doble de su tamaño. Caza en grupo.
ggzd8q|Um polvo vermelho que fica amarelo no susto, escurece e some.|Un pulpo rojo que se pone amarillo del susto, se oscurece y desaparece.
ka0doj|Pálido, com luz dourada por dentro. Vive onde quase nada vive.|Pálido, con luz dorada por dentro. Vive donde casi nada vive.
1lrj3me|Uma fita com a cauda acesa como um pavio.|Una cinta con la cola encendida como una mecha.
1egbttr|Um camarão cor de areia que pula em nuvens quando você chega.|Un camarón color arena que salta en nubes cuando te acercas.
y6z328|Grande, lento e azul-escuro. Três metros e meio, manso como uma vaca.|Grande, lento y azul oscuro. Tres metros y medio, manso como una vaca.
x7s1n|Grande e vermelho-sangue. Anda em pares e evita todo mundo.|Grande y rojo sangre. Va en pareja y evita a todos.
1rljdbb|Grande, redondo e amarelo. Flutua como uma moeda de ouro.|Grande, redondo y amarillo. Flota como una moneda de oro.
1b6f67s|Três metros de laranja com faixas escuras. Nenhum dente para temer.|Tres metros de naranja con franjas oscuras. Ni un diente que temer.
1f96kj5|Cinza, com olhos de brasa. Impossível de ver até se mexer.|Gris, con ojos de brasa. Imposible de ver hasta que se mueve.
rdtpk0|Nove metros em todas as cores quentes. Passa devagar e nem liga para você.|Nueve metros en todos los colores cálidos. Pasa despacio y ni te mira.
mpti6s|Fino, vermelho com faixas pretas. Vive em cardumes apertados.|Fino, rojo con franjas negras. Vive en cardúmenes apretados.
k5r5cs|Um peixe-anjo preto com as bordas laranja brilhando.|Un pez ángel negro con los bordes naranjas brillando.
19k62xa|Grande e pesado, cinza com rachaduras laranja. Fica de boca aberta entre as pedras.|Grande y pesado, gris con grietas naranjas. Se queda con la boca abierta entre rocas.
14si3sj|Pequenininho e laranja. Vê a faca chegando e desvia.|Pequeñito y naranja. Ve venir el cuchillo y lo esquiva.
f4pyvs|Um baiacu amarelo. Bata nele e vira uma bola até se acalmar.|Un pez globo amarillo. Golpéalo y se vuelve una bola hasta calmarse.
1iwni0r|Transparente, com um brilho amarelo. O cardume parece vidro aceso.|Transparente, con un brillo amarillo. El cardumen parece vidrio encendido.
1u2og0t|Preto e redondo, com uma brasa na barriga. No escuro, só se vê a luz.|Negro y redondo, con una brasa en la panza. En la oscuridad solo se ve la luz.
bt10ho|Uma arraia preta com um brilho vermelho nas asas.|Una raya negra con un brillo rojo en las alas.
d0gngl|Chato, amarelo-marrom com faixas escuras. Sempre em pares.|Plano, pardo amarillo con franjas oscuras. Siempre en pareja.
1ewi6ju|Um quadradinho amarelo de pintas pretas. Nada como um brinquedo perdido.|Un cuadradito amarillo con puntos negros. Nada como un juguete perdido.
t30g5k|Fino, laranja e branco. Desvia da faca antes do golpe.|Fino, naranja y blanco. Esquiva el cuchillo antes del golpe.
3kewx6|Enorme, redondo e laranja. Deita de lado na superfície para se esquentar.|Enorme, redondo y naranja. Se echa de lado en la superficie para calentarse.
880xxd|Pequenininho, preto com a barriga laranja. Cardumes enormes.|Pequeñito, negro con la panza naranja. Cardúmenes enormes.
1mymgsx|Uma fita transparente com um brilho laranja por dentro.|Una cinta transparente con un brillo naranja por dentro.
kc12e9|Uma fita dourada com uma nadadeira vermelha. Ondula como bandeira.|Una cinta dorada con una aleta roja. Ondea como bandera.
1s2qmgv|Vermelho com faixas amarelas. Não para quieto um segundo.|Rojo con franjas amarillas. No para ni un segundo.
pzaf3y|Uma enguia vermelha e branca que passa entre os tentáculos sem se queimar.|Una anguila roja y blanca que pasa entre los tentáculos sin picarse.
9j9ji9|Alto, redondo e amarelo, com uma listra preta no olho.|Alto, redondo y amarillo, con una raya negra en el ojo.
4a48r|Nadadeiras enormes da cor do fogo. Parece queimar, mas é inofensivo.|Aletas enormes color fuego. Parece arder, pero es inofensivo.
wwj9zt|Lento e elegante, com véus cor de brasa que ondulam como fumaça.|Lento y elegante, con velos color brasa que ondulan como humo.
xftz2l|Um cavalo-marinho cinza de olhos laranja, invisível até se mexer.|Un caballito gris de ojos naranjas, invisible hasta que se mueve.
y61016|Lulinhas que brilham como faíscas, sempre em grupo.|Calamarcitos que brillan como chispas, siempre en grupo.
177hvxi|Laranja com faixas pretas. Nunca sai de perto dos tentáculos.|Naranja con franjas negras. Nunca se aleja de los tentáculos.
16vdswf|Uma moreia preta com pintas laranja. Parece brava, mas só come camarão.|Una morena negra con motas naranjas. Parece fiera, pero solo come camarón.
hzl3k2|Camarõezinhos vermelhos que brilham como uma nuvem de faíscas.|Camaroncitos rojos que brillan como una nube de chispas.
19ygfm9|Grande e preguiçoso, com manchas marrons. Fica na sombra do recife.|Grande y perezoso, con manchas marrones. Se queda a la sombra del arrecife.
1a6idsw|Uma arraia cinza e transparente, como fumaça no fundo.|Una raya gris y transparente, como humo en el fondo.
grcx27|Um metro e meio de prata e carvão. Parado, e de repente longe.|Metro y medio de plata y carbón. Quieto, y de pronto lejos.
1s76taj|Pequenininho, com uma listra laranja acesa. O cardume parece um fio de luzes.|Pequeñito, con una raya naranja encendida. El cardumen parece un hilo de luces.
6wltrx|Cinza-claro e cheio de furinhos, tão leve que boia.|Gris claro y lleno de agujeritos, tan ligero que flota.
2icy0q|Camarõezinhos amarelos que pulam em nuvens quando algo passa.|Camaroncitos amarillos que saltan en nubes cuando algo pasa.
14zxy8r|Fino como um dedo e vermelho. Finge ser um tentáculo.|Fino como un dedo y rojo. Finge ser un tentáculo.
1tclfij|Laranja, com pintas que estalam. Bata nele e leva um choque.|Naranja, con motas que chispean. Golpéalo y te da una descarga.
djtcsj|Listras vermelhas e brancas e uma coroa de espinhos. Age como dono do recife.|Rayas rojas y blancas y una corona de espinas. Actúa como dueño del arrecife.
381t68|Vermelho e dourado, com um bico que rói as pedras.|Rojo y dorado, con un pico que roe las rocas.
1qnzj9q|Chato e dourado, do tamanho de uma moeda. O cardume pisca na luz.|Plano y dorado, del tamaño de una moneda. El cardumen destella con la luz.
1owfb2j|Roxo-escuro com pontinhos de luz. Espera no escuro, pisca tudo de uma vez, paralisa o peixe e engole. Lindo e assustador.|Morado oscuro con puntitos de luz. Espera a oscuras, destella de golpe, paraliza al pez y se lo traga. Hermoso y siniestro.
tnjg2k|Um peixinho de lava que adora atirar bolhas. Estas queimam.|Un pececito de lava que adora disparar burbujas. Estas queman.
jqisf3|Preto, rachado de laranja, com asas vermelhas. Guarda a ilha e voa em cima de você. Não entra em água funda.|Negro, agrietado en naranja, con alas rojas. Cuida la isla y vuela hacia ti. No entra en agua profunda.
e4cdzs|Sete metros de couro preto e dentes de brasa. É o dono da Montanha de Fogo. Não sabe nadar: fuja para o fundo.|Siete metros de cuero negro y dientes de brasa. Es el dueño de la Montaña de Fuego. No sabe nadar: huye a lo profundo.
1y5lvvx|Um lagarto branco do tamanho de um ônibus, com olhos azuis enormes. Sempre com fome: entra no mar para pegar peixes, e pega quem pisar na ilha.|Un lagarto blanco del tamaño de un autobús, con enormes ojos azules. Siempre con hambre: entra al mar por peces, y va por quien pise su isla.
j7l0sj|Vinte metros em forma de tubarão, com placas pretas e brilho laranja. Rodeia e depois ataca.|Veinte metros con forma de tiburón, con placas negras y brillo naranja. Te rodea y luego embiste.
p9f311|Uma lula de trinta metros, dourada e laranja. Avança, agarra e aperta forte. Corte para se soltar.|Un calamar de treinta metros, dorado y naranja. Se lanza, agarra y aprieta fuerte. Córtalo para soltarte.
a3g7rr|Uma água-viva de seis metros, amarela e vermelha, com vinte e cinco metros de tentáculos que queimam.|Una medusa de seis metros, amarilla y roja, con veinticinco metros de tentáculos que pican.
tfwg7o|Um cavalo-marinho de quinze metros da cor do pôr do sol. Não fique na frente da cabeça.|Un caballito de quince metros color atardecer. No te pongas frente a su cabeza.
aky8wt|Pequeno, rápido e vermelho como brasa. O primeiro peixe que se vê em Vireth.|Pequeño, rápido y rojo como brasa. El primer pez que se ve en Vireth.
1wlsouo|Preto, quase só boca, com uma luz na ponta de uma vara. A presa só vê a luz.|Negro, casi pura boca, con una luz en la punta de una vara. La presa solo ve la luz.
l3wp1n|Uma vela amarela enorme nas costas, para parecer maior. Quase sempre funciona.|Una vela amarilla enorme en el lomo, para parecer más grande. Casi siempre funciona.
1hiwocz|Verde-escuro e laranja, com um olho falso perto da cauda. Curioso com mergulhadores.|Verde oscuro y naranja, con un ojo falso cerca de la cola. Curioso con los buzos.
1tkphg|Anda no fundo com as nadadeiras e nunca deixa os ovos. Se você chega, ele fica na frente.|Camina por el fondo con las aletas y nunca deja sus huevos. Si te acercas, se pone delante.
80sd8u|Uma bola com olho e cauda. Sem espinho, sem dente, sem opinião.|Una bola con ojo y cola. Sin espinas, sin dientes, sin opinión.
6lt7kd|Uma bola azul de barriga branca que sobe e desce entre as algas.|Una bola azul de panza blanca que sube y baja entre las algas.
1iexzdz|Uma bola branca de pintas pretas. Parece um dado flutuando.|Una bola blanca con puntos negros. Parece un dado flotante.
10gojoj|Uma bola que brilha azul no escuro, como uma lanterna perdida.|Una bola que brilla azul en la oscuridad, como un farol perdido.
1uj3pkb|Uma bola laranja de um metro e meio. Ainda inofensiva. Ainda redonda.|Una bola naranja de metro y medio. Sigue inofensiva. Sigue redonda.
dkht7u|Uma bola vermelha acesa, como uma brasa com cauda.|Una bola roja encendida, como una brasa con cola.
9irw38|Uma bolinha de cinzas com olhos laranja, que nada.|Una bolita de ceniza con ojos naranjas, que nada.
7ql8pd|Redondo, lento e de olhos arregalados. Bate nas coisas.|Redondo, lento y de ojos saltones. Se choca con las cosas.
1rz83mb|Alto, chato e verde. Vira de lado e some nas algas.|Alto, plano y verde. Se pone de canto y desaparece en las algas.
36dbyw|Um graveto com um olho. Fica parado em pé entre as algas.|Una ramita con un ojo. Se queda quieto de pie entre las algas.
8b7j6i|Tem uma garra grande e não foge de ninguém. Chegue perto demais e leva um beliscão.|Tiene una pinza grande y no huye de nadie. Acércate mucho y te pellizca.
1ouuv7r|Um peixe vermelho comum, de barriga rosa. Anda em grupinhos.|Un pez rojo común, de panza rosa. Va en grupitos.
mozd7v|Vermelha, com duas garras grandes. Anda para a frente e foge de ré.|Roja, con dos pinzas grandes. Camina hacia delante y huye de espaldas.
1u42z60|Uma lagosta que nasceu azul. Uma em dois milhões.|Una langosta que nació azul. Una en dos millones.
1hw2cl2|A lagosta mais rara: uma em trinta milhões.|La langosta más rara: una en treinta millones.
qii2wq|Dois metros de lagosta numa caverna de areia. Deixa você olhar, a não ser que tenha machucado uma lagosta.|Dos metros de langosta en una cueva de arena. Te deja mirar, salvo que hayas herido a una langosta.
dj1v1k|Do tamanho do seu antebraço. Se você chega perto, o grupo todo foge de ré.|Del tamaño de tu antebrazo. Si te acercas, todo el grupo huye hacia atrás.
c26on8|Dá para ver através dela. Só os olhos aparecem.|Se ve a través de él. Solo se notan los ojos.
1k5flzy|Menor que um dedo e acesa em azul. O grupo parece faíscas.|Más pequeño que un dedo y encendido en azul. El grupo parece chispas.
1aezqxh|Oito braços e corpo mole. Anda entre as pedras e olha de volta para você.|Ocho brazos y cuerpo blando. Anda entre las rocas y te devuelve la mirada.
17fhzz|Pequeno, com anéis azuis. No mar de verdade é muito venenoso; aqui é tímido.|Pequeño, con anillos azules. En el mar real es muy venenoso; aquí es tímido.
1f6r49j|Uma lula de vinte e seis metros. Observa, avança e esmaga você nos braços. Corte rápido para se soltar.|Un calamar de veintiséis metros. Observa, se lanza y te aprieta con los brazos. Corta rápido para soltarte.
sbfd2w|Um peixe dourado comum de um metro e meio. Não tem medo de nada: bata e ele morde de volta.|Un pez dorado común de metro y medio. No le teme a nada: golpéalo y te muerde.
8rc3nm|Um peixe azul simples. Um dos primeiros que você vê.|Un pez azul sencillo. Uno de los primeros que ves.
111f1na|Um metro e meio de fita azul. Segue em linha reta, no seu ritmo.|Metro y medio de cinta azul. Sigue en línea recta, a su ritmo.
yvbpjn|Azul-escuro e quase tão largo quanto comprido. Nunca teve pressa.|Azul oscuro y casi tan ancho como largo. Nunca tuvo prisa.
1ysg9rz|Nariz de agulha. Dispara assim que alguém olha.|Nariz de aguja. Sale disparado en cuanto alguien lo mira.
1i8hgba|Um disco finíssimo que foge de lado.|Un disco finísimo que huye de canto.
140g7pa|Redondo, branco e chato como um prato. Vira de lado e some.|Redondo, blanco y plano como un plato. Se pone de canto y desaparece.
1v06ox4|Anguloso, de ombros duros. Pasta na grama.|Anguloso, de hombros duros. Pasta en el pasto.
5swohh|Só asa e cauda fina, rente à grama. Inofensiva.|Pura ala y cola fina, a ras del pasto. Inofensiva.
p9w60p|Respira ar e é curiosa. O grupo sobe junto para respirar.|Respira aire y es curiosa. El grupo sube junto a respirar.
kn3h0r|Pasta devagar e sobe para respirar duas vezes por minuto. O casco resolve o resto.|Pasta despacio y sube a respirar dos veces por minuto. El caparazón hace el resto.
4pjwux|Azul-acinzentada, vive no campo aberto de grama. Um pouco menor e nada mais rápida.|Azul grisáceo, vive en los pastos abiertos. Algo más pequeña y nada más rápida.
e5jrw7|Vermelho-ferrugem. Casco vermelho em coral vermelho: quase invisível.|Rojo óxido. Caparazón rojo sobre coral rojo: casi invisible.
th9hp1|Quase uma esfera. Largo demais para se esconder, lento demais para fugir.|Casi una esfera. Muy ancho para esconderse, muy lento para huir.
1p6zbub|Dorme na areia entre uma respiração e outra. Gorda, rápida e inofensiva.|Duerme en la arena entre respiros. Gorda, rápida e inofensiva.
gbwfwx|Quase invisível até se mexer. Como poeira num raio de sol.|Casi invisible hasta que se mueve. Como polvo en un rayo de sol.
1suo5rs|Vermelho e creme, da cor do coral onde mora.|Rojo y crema, del color del coral donde vive.
1rn2dwx|Laranja com faixas. No susto, solta todas as bolhas e dispara.|Naranja con franjas. Del susto suelta todas sus burbujas y huye.
1pcw47z|Cor de fogo, com a cauda bem dividida.|Color fuego, con la cola muy bifurcada.
1vj1lt3|Um tijolo que nada. Lento, blindado e tranquilo.|Un ladrillo que nada. Lento, blindado y tranquilo.
1rjstfc|Espinhoso e escuro, com a barriga de brasa. Boia mais do que nada.|Espinoso y oscuro, con panza de brasa. Flota más de lo que nada.
w68lsj|Um baiacu verde de espinhos amarelos. Bata nele e solta uma nuvem de veneno.|Un pez globo verde de espinas amarillas. Golpéalo y suelta una nube de veneno.
j5zgeb|Azul com pintas que estalam. Bata nele: vira uma bola e dá choque. Você fica parado por um segundo.|Azul con motas que chispean. Golpéalo: se hace bola y da una descarga. Te paraliza un segundo.
13qxdb|Uma bolota de gosma verde que nada. A faca passa direto. Só um stalker acaba com ele: engole inteiro.|Un pegote de baba verde que nada. El cuchillo lo atraviesa. Solo un stalker acaba con él: se lo traga entero.
f9v7by|Um baiacu comum, bege e lento. No susto vira uma bola de espinhos.|Un pez globo común, beige y lento. Del susto se vuelve una bola de púas.
jkt3hw|Um baiacu cinza de olhos laranja. Vira uma bola de cinza com espinhos.|Un pez globo gris de ojos naranjas. Se vuelve una bola de ceniza con púas.
oevk5a|Vermelho, de barriga amarela. Bata nele e vira uma bola que brilha como brasa.|Rojo, de panza amarilla. Golpéalo y se vuelve una bola que brilla como brasa.
1h5rohn|Roxo e gordinho. Cresce a cada golpe, até três vezes o tamanho. Não tente matar.|Morado y gordito. Crece con cada golpe, hasta tres veces su tamaño. No intentes matarlo.
1tczjfr|Um triângulo amarelo perfeito. O grupo passa como dardos.|Un triángulo amarillo perfecto. El grupo pasa como dardos.
mmtjya|Um triângulo azul-escuro que passa em pares entre as algas.|Un triángulo azul oscuro que pasa en pareja entre las algas.
9x8i5g|Um triângulo branco de listras pretas. Difícil contar quantos são.|Un triángulo blanco de rayas negras. Difícil contar cuántos son.
cxw0js|Um triângulo violeta de dois metros e meio. Desliza sozinho no escuro.|Un triángulo violeta de dos metros y medio. Se desliza solo en la oscuridad.
1lszvsi|Um triângulo laranja e vermelho, como a ponta de uma chama.|Un triángulo naranja y rojo, como la punta de una llama.
18u8t0|Um triângulo amarelo-enxofre de bordas verdes que brilha um pouco.|Un triángulo amarillo azufre de bordes verdes que brilla un poco.
1rudar6|Branco com listras pretas, igual a uma zebra. Não dá para saber onde um acaba.|Blanco con rayas negras, igual que una cebra. No se sabe dónde acaba uno.
matybb|A versão de Vireth: cinza com listras pretas e olhos laranja.|La versión de Vireth: gris con rayas negras y ojos naranjas.
1k2nsj8|Creme, com uma vela azul enorme. Adora atirar bolhas em você. Não dói nada.|Crema, con una vela azul enorme. Adora dispararte burbujas. No duele nada.
9qtiw6|Parece uma pedra e é duro como uma. Os stalkers que tentaram quebraram os dentes.|Parece una piedra y es duro como una. Los stalkers que lo intentaron se rompieron los dientes.
19fsp1a|Uma pedra redonda com lâminas em volta e dois olhos dourados. Ninguém mexe com ele.|Una piedra redonda con cuchillas alrededor y dos ojos dorados. Nadie se mete con él.
pda4py|O mais rápido do pedaço. Desvia de tudo, mas precisa de um segundo entre um desvio e outro. Essa é a sua chance.|El más rápido de la zona. Lo esquiva todo, pero necesita un segundo entre esquives. Esa es tu oportunidad.
d8t1a3|Gordo e lento, parece um pedaço de lava. Solta bolhinhas sem parar. Inofensivo.|Gordo y lento, parece un trozo de lava. Suelta burbujitas sin parar. Inofensivo.
10tfjxz|Vermelho-escuro. Chegue perto e ele esquenta até quase branco, e queima. Afaste-se e ele esfria.|Rojo oscuro. Acércate y se calienta hasta casi blanco, y quema. Aléjate y se enfría.
o1qxxb|Uma enguia preta com anéis laranja e dentes de brasa. Caça peixes e morde quem chega perto. Não liga para sucata.|Una anguila negra con anillos naranjas y dientes de brasa. Caza peces y muerde a quien se acerca. No le importa la chatarra.
qooexs|Uma arraia verde enorme com boca de sapo. Pega peixinhos com uma língua rosa grudenta. Você é grande demais.|Una raya verde enorme con boca de rana. Atrapa pececitos con una lengua rosa pegajosa. Tú eres muy grande.
79kptm|Um metro e meio de azul e prata com uma vela pintada. Vê o ataque e já foi embora.|Metro y medio de azul y plata con una vela moteada. Ve el ataque y ya se fue.
o3czqf|A versão de Vireth: cinza, com vela de carvão. Mais rápido que tudo ali.|La versión de Vireth: gris, con vela de carbón. Más rápido que todo allí.
1cmr8na|Uma enguia cinza com uma boca preta enorme. Ferida, solta uma nuvem de cinzas e foge dentro dela.|Una anguila gris con una boca negra enorme. Herida, suelta una nube de ceniza y huye dentro.
mgsdcd|Pesado, de cabeça redonda enorme e costas com espinhos. Come no fundo.|Pesado, de cabeza redonda enorme y lomo con espinas. Come en el fondo.
1h3jojb|Baixinho e blindado, da cor das pedras. Você só o acha ao se mexer.|Bajito y blindado, del color de las rocas. Solo lo ves al moverte.
4i6vb|Larga e chata, desliza rente às pedras.|Ancha y plana, se desliza a ras de las rocas.
1tf1zzl|Três metros e meio de corda listrada. Escorre entre as pedras e some.|Tres metros y medio de cuerda rayada. Se escurre entre las rocas y desaparece.
iuhqe4|Finge ser coral: para de cabeça para baixo e abre um leque vermelho.|Finge ser coral: se queda de cabeza y abre un abanico rojo.
lniyvy|Quase transparente, com um brilho fraco nas bordas. Parece um pedaço solto do coral.|Casi transparente, con un leve brillo en los bordes. Parece un trozo suelto del coral.
1o3stz8|Redondo e coberto de caroços. Parece tanto coral que ninguém nota.|Redondo y cubierto de bultos. Se parece tanto al coral que nadie lo nota.
12zbv7t|Pasta no coral de cabeça baixa. O bicho mais comum do fundo.|Pasta en el coral con la cabeza gacha. El animal más común del fondo.
ldlbef|Uma cabeça num buraco e dois metros de corpo atrás. Sai quando você já desistiu.|Una cabeza en un hueco y dos metros de cuerpo detrás. Sale cuando ya te rendiste.
1iifi7d|Preto, com uma linha de calor em cada lado. Fica na água quente da chaminé e não sai.|Negro, con una línea de calor en cada lado. Se queda en el agua caliente de la chimenea y no se mueve.
1fhoukz|Cinza como o chão e quase enterrada. Você só vê a nuvem que ela deixa.|Gris como el suelo y casi enterrada. Solo ves la nube que deja.
1pki07o|Milhares deles na água quente, todos cegos. Seguem o calor.|Miles en el agua caliente, todos ciegos. Siguen el calor.
1ozt40i|Feito de ouro macio. Lento, pesado e vale a pena cortar.|Hecho de oro blando. Lento, pesado y vale la pena cortarlo.
1h8ifao|Facetado e quase sem cor. Pega a pouca luz que chega ali.|Facetado y casi sin color. Atrapa la poca luz que llega ahí.
4a4vxf|Nuvens que brilham rosa. Por causa deles a caverna nunca fica escura.|Nubes que brillan rosa. Por ellos la cueva nunca está oscura.
rb3klp|Rápido e brilhante. Há muitos entre os cristais.|Rápido y brillante. Hay muchos entre los cristales.
1qypf9p|Onze metros de pedra lapidada. Bata forte e ele para, endurece e se cura. Só vence quem não para de bater.|Once metros de piedra tallada. Golpéalo fuerte y se detiene, se endurece y se cura. Solo gana quien no deja de golpear.
95r879|Uma enguia que brilha. Às vezes é a única coisa visível na fossa.|Una anguila que brilla. A veces es lo único visible en la fosa.
8hidl8|Espelhado e muito rápido. O cardume vira junto e pisca no escuro.|Espejado y muy rápido. El cardumen gira junto y destella en la oscuridad.
rnr7vx|Um metro de fita violeta solta no escuro.|Un metro de cinta violeta suelta en la oscuridad.
3q8c5a|Bronze e blindado, vive na sombra do tesouro.|Bronce y blindado, vive a la sombra del botín.
18shwxx|Come os floquinhos que caem do mar aberto. Nuvens deles pairam no escuro.|Come los copitos que caen del mar abierto. Nubes de ellos flotan en la oscuridad.
1vb71hq|Uma água-viva pálida e lenta. Parece não notar nada.|Una medusa pálida y lenta. Parece no notar nada.
15c3e5m|Come plâncton no mar aberto, em fitas soltas.|Come plancton en mar abierto, en cintas sueltas.
13hleod|Veio atrás do Glimmerfin. Não liga para você, mas briga com stalkers e com quem o cortar.|Vino por el Glimmerfin. No le importas, pero pelea con stalkers y con quien lo corte.
1yxks4m|Dezoito metros de tubarão. Rodeia você e, quando para de rodear, ataca. Saia da frente ou corte na hora.|Dieciocho metros de tiburón. Te rodea y, cuando deja de hacerlo, embiste. Apártate o córtalo al llegar.
1l28eha|Louco por sucata. Mastiga, carrega e morde quem atrapalha.|Loco por la chatarra. La mastica, la carga y muerde a quien moleste.
1k58kec|O protetor dos stalkers, bem maior e cheio de cicatrizes. Deixa você em paz até um deles se ferir.|El protector de los stalkers, mucho más grande y lleno de cicatrices. Te deja en paz hasta que hieran a uno.
1y9ut61|Um rustjaw cinza de Frostmere com olhos pretos como buracos. Não quer sucata: só caça.|Un rustjaw gris de Frostmere con ojos negros como hoyos. No quiere chatarra: solo caza.
z5v066|Quatro metros e meio, preto e cheio de cicatrizes, com dentes de gelo. Ataca tudo o que entra na área dele.|Cuatro metros y medio, negro y lleno de cicatrices, con dientes de hielo. Ataca todo lo que entra en su zona.
2updts|Inimigo dos Olhos-Negros: pálido, com olhos brancos que brilham. Às vezes eles formam um exército.|Enemigo de los Ojos Negros: pálido, con ojos blancos que brillan. A veces forman un ejército.
1yllvlt|Um Olho-Branco de treze metros, com olhos como duas luas. Na guerra, costuma liderar.|Un Ojo Blanco de trece metros, con ojos como dos lunas. En la guerra suele liderar.
1ykfsf2|Um peixe com oito pernas compridas. Fica parado no escuro; chegue perto e ele corre e morde.|Un pez con ocho patas largas. Se queda quieto en la oscuridad; acércate y corre a morderte.
630bkp|Um stalker comprido como baleia, com corpo de verme. Cava túneis, sai da areia e volta em outro lugar.|Un stalker largo como ballena, con cuerpo de gusano. Cava túneles, sale de la arena y vuelve en otro lugar.
1cjyz6q|Uma baleia de dezoito metros com lava nas costas. Ignora você até levar um golpe. Só escaneie: é mais sábio.|Una ballena de dieciocho metros con lava en el lomo. Te ignora hasta que la golpeas. Solo escanéala: es más sabio.
179h49g|Uma baleia verde de trinta e quatro metros, com um jardim nas costas. Pacífica, mas não bata nela. Só escaneie.|Una ballena verde de treinta y cuatro metros, con un jardín en el lomo. Pacífica, pero no la golpees. Solo escanéala.
1fjhog8|Uma baleia azul-clara com gelo eterno nas costas. Ignora você até levar um golpe. Só escaneie.|Una ballena azul claro con hielo eterno en el lomo. Te ignora hasta que la golpeas. Solo escanéala.
1uvqr47|Senta num tesouro que os súditos trazem. Ignora você até levar um golpe.|Se sienta en un botín que le traen sus súbditos. Te ignora hasta que lo golpeas.
1lz2ezw|Flutua na floresta distante com nadadeiras como folhas rasgadas.|Flota en el bosque lejano con aletas como hojas rotas.
miatvr|Parado entre as algas, quase impossível de ver até se mexer.|Quieto entre las algas, casi imposible de ver hasta que se mueve.
zdezxz|Um peixe enorme aceso por dentro. A luz é uma isca: chegue perto e ele apaga tudo.|Un pez enorme encendido por dentro. La luz es un señuelo: acércate y la apaga.
lnmmix|Seis metros e meio de lagarto, e a ilha é dele. Não segue você em água funda.|Seis metros y medio de lagarto, y la isla es suya. No te sigue a lo profundo.
qjeop9|Oito pernas e dois olhos em hastes. Qualquer coisa chega perto e ele foge de lado.|Ocho patas y dos ojos en tallos. Si algo se acerca, huye de lado.
1c7syde|Igual ao Craber, só que azul. E mais raro.|Igual que el Craber, pero azul. Y más raro.
ahvsou|Cinco braços, nenhum rosto e nenhuma pressa. Toque nela e ela se encolhe.|Cinco brazos, ninguna cara y ninguna prisa. Tócala y se encoge.
t57u5d|Uma concha em cima de oito pernas compridas. Tem espinhos, mas nunca usa.|Una concha sobre ocho patas larguísimas. Tiene espinas, pero nunca las usa.
60q102|Uma água-viva laranja de cinco metros, com vinte metros de tentáculos. Em cima é segura; embaixo, não.|Una medusa naranja de cinco metros, con veinte metros de tentáculos. Arriba es segura; abajo, no.
148lk7r|Clara e pálida, com quatro anéis. Parece inofensiva, mas queima.|Clara y pálida, con cuatro anillos. Parece inofensiva, pero pica.
rav6l0|Toda rosa, com tentáculos compridos. Bonita, e queima.|Toda rosa, con tentáculos largos. Bonita, y pica.
vx3vo0|Laranja, com tentáculos mais compridos do que parecem.|Naranja, con tentáculos más largos de lo que parecen.
7niw5z|Roxa e brilha no escuro. Fácil de ver, ainda bem, porque queima.|Morada y brilla en la oscuridad. Fácil de ver, por suerte, porque pica.
1172sp5|Todas as cores do arco-íris. A mais bonita, e queima igual às outras.|Todos los colores del arcoíris. La más bonita, y pica igual que las otras.
ew3da|Dourado e quase sempre em par, às vezes de caudas dadas.|Dorado y casi siempre en pareja, a veces con las colas enlazadas.
d3l032|O menor de todos: do tamanho de um dedo, rosa e cheio de bolinhas.|El más pequeño: del tamaño de un dedo, rosa y lleno de bultitos.
xrh902|Meio metro, marrom, de barriga redonda. É o pai que carrega os ovos.|Medio metro, marrón, de panza redonda. El padre lleva los huevos.
1dx001a|Treze metros, lento e calmo. Mas não fique na frente: a cabeça dele bate num piscar de olhos.|Trece metros, lento y tranquilo. Pero no te pongas delante: su cabeza golpea en un parpadeo.
ei0s5k|Um caranguejo com casca de ferrugem. Vive agarrado ao casco do submarino.|Un cangrejo con caparazón de óxido. Vive aferrado al casco del submarino.
1yfkbab|Quatro pernas e pouco apetite. Anda pela ilha e nem liga para você, até ser cortado.|Cuatro patas y poco apetito. Camina por la isla y ni te mira, hasta que lo cortas.
fisn9y|Chega para roubar você e foge para a floresta. Mate-o e recupere tudo.|Viene a robarte y huye al bosque. Mátalo y recuperas todo.
xepb6b|Dono da floresta distante. Em vez de lutar, chama kelpers para roubar você.|Dueño del bosque lejano. En vez de pelear, llama kelpers para robarte.
vff9v8|Nada do seu lado e ataca quem vier atrás de você. Nunca morde o amigo.|Nada a tu lado y ataca a quien venga por ti. Nunca muerde a su amigo.
8gsryx|Pasta no recife e não quer briga. Encurralado, incha e ergue uma jaula de espinhos.|Pasta en el arrecife y no quiere pelea. Acorralado, se hincha y levanta una jaula de espinas.
12x1nuy|Come stalkers inteiros. Nunca machuca você, e a faca não acerta. Deixe em paz.|Come stalkers enteros. Nunca te hace daño, y el cuchillo no le da. Déjala en paz.
1gpmuqm|Uma baleia de ferrugem com boca de rustjaw. Odeia stalkers, engole todos inteiros, e não liga para você.|Una ballena de óxido con boca de rustjaw. Odia a los stalkers, se los traga enteros, y no le importas.
1x8x0lg|Preta e branca com nadadeiras azuis. Caça leões-marinhos e lontras, e não gosta de visitas.|Negra y blanca con aletas azules. Caza leones marinos y nutrias, y no le gustan las visitas.
k1xuey|Branco como a neve. Toma sol em grupos barulhentos e desce para pescar.|Blanco como la nieve. Toma el sol en grupos ruidosos y baja a pescar.
5b6s6v|Pequena e branca. Boia de barriga para cima e corre para a neve quando a orca vem.|Pequeña y blanca. Flota boca arriba y corre a la nieve cuando viene la orca.
1wt16cw|Uma baleia branca e peluda com olhos azuis que brilham de longe. Rodeia e ataca, mas é mais fraca que outros leviatãs.|Una ballena blanca y peluda con ojos azules que brillan de lejos. Rodea y embiste, pero es más débil que otros leviatanes.
1d3gyp|Um Glimmerfin de casaco: pelo branco e macio contra o frio. O primeiro peixe de Frostmere.|Un Glimmerfin con abrigo: pelo blanco y suave contra el frío. El primer pez de Frostmere.
14zc2uf|Um baiacu cinza com pintas de neve. No susto vira uma bola de espinhos.|Un pez globo gris con motas de nieve. Del susto se vuelve una bola de púas.
3df59p|Prateado com um brilho azul. Tem anticongelante no sangue.|Plateado con un brillo azul. Tiene anticongelante en la sangre.
no77t|Pequeno e branco, em cardumes enormes. A comida de todo mundo em Frostmere.|Pequeño y blanco, en cardúmenes enormes. La comida de todos en Frostmere.
13dijga|Pequenininho e transparente, como um pedaço de gelo que aprendeu a nadar.|Pequeñito y transparente, como un trozo de hielo que aprendió a nadar.
1sdynjn|Chato e branco, invisível na neve até se mexer.|Plano y blanco, invisible en la nieve hasta que se mueve.
1sjrc1l|Gordo, de costas azul-escuras com pintas claras. Anda em pares.|Gordo, de lomo azul oscuro con motas claras. Va en pareja.
1ny4lo1|Rosa e branco, em nuvens. Todo mundo come.|Rosa y blanco, en nubes. Todos se lo comen.
1729epl|Redondo, lento e claro como gelo, com uma luz azul por dentro.|Redondo, lento y claro como el hielo, con una luz azul por dentro.
1n1pnz8|Brilha verde e violeta como a aurora. Linda, e queima.|Brilla verde y violeta como la aurora. Hermosa, y pica.
1v4uid2|Comprida e clara como gelo, com uma linha azul no meio.|Largo y claro como el hielo, con una línea azul en medio.
10z5d24|Branco com anéis azuis. Se segura na alga para a corrente não levar.|Blanco con anillos azules. Se agarra al alga para que no lo lleve la corriente.
ji2mtv|Parece um pinguim e nada como um, em gangues rápidas.|Parece un pingüino y nada como uno, en pandillas rápidas.
h06ro1|Azul-escuro com uma isca de gelo acesa. Tudo nada até a luz.|Azul oscuro con un señuelo de hielo encendido. Todo nada hacia la luz.
81jcck|Transparente, com as bordas azuis. Como uma folha de gelo solta.|Transparente, con los bordes azules. Como una lámina de hielo suelta.
17u858p|Uma moreia branca que abre a boca para assustar. Só come krill.|Una morena blanca que abre la boca para asustar. Solo come krill.
uupk1b|Listras verdes e violeta que brilham. O cardume parece um pedaço da aurora.|Rayas verdes y violetas que brillan. El cardumen parece un trozo de aurora.
av96d9|Cara de monstro, dentes de gelo, tamanho de uma bola de futebol.|Cara de monstruo, dientes de hielo, tamaño de un balón.
j09ca9|Branco com as pontas azuis. No susto, solta uma nuvem e some.|Blanco con las puntas azules. Del susto suelta una nube y desaparece.
1msvp6k|Cinza, com um chifre em espiral. Duelam em pares.|Gris, con un cuerno en espiral. Se baten en duelo.
1a6i8sp|Casco branco como neve. No perigo, se fecha e afunda. Espere quieto e ela espia.|Caparazón blanco como nieve. En peligro, se cierra y se hunde. Espera quieto y se asoma.
m5ld64|Uma bolota azul gigante que cospe bolhas: um toque mata. Cada bolha a deixa menor, e pequena dá para cortar.|Un pegote azul gigante que escupe burbujas: un toque mata. Cada burbuja lo encoge, y pequeño se puede cortar.
1eybypc|Branco como geada com faixas azuis. Belisca o gelo em pares.|Blanco como escarcha con franjas azules. Picotea el hielo en pareja.
m2vusi|O peixe-palhaço de Frostmere: azul-gelo com três faixas brancas.|El pez payaso de Frostmere: azul hielo con tres franjas blancas.
19z4b9y|Branco e azul, com espinhos abertos como geada na janela. Não toque.|Blanco y azul, con espinas abiertas como escarcha en la ventana. No lo toques.
17ucy04|Vive na água quente das fontes, o único lugar sem frio.|Vive en el agua caliente de los chorros, el único lugar sin frío.
wnzlvu|Grande como um mergulhador. Espera alguém passar na frente da boca.|Grande como un buzo. Espera a que algo pase frente a su boca.
ppejpp|Cinza e muito antigo, com placas nas costas. Estava aqui antes do gelo.|Gris y muy antiguo, con placas en el lomo. Ya estaba antes del hielo.
1gm29ez|Comprido e transparente. Fica imóvel e ataca num piscar.|Largo y transparente. Se queda inmóvil y ataca en un parpadeo.
1v6pbqo|Azul-escuro com pintas brancas. O cardume parece neve caindo.|Azul oscuro con motas blancas. El cardumen parece nieve cayendo.
25vqps|Pequeno e facetado como uma lasca de gelo. Brilha nas cavernas.|Pequeño y facetado como una astilla de hielo. Brilla en las cavernas.
1ft6vdx|Três metros de peixe-lua branco. Não faz ideia de que é enorme.|Tres metros de pez luna blanco. No tiene idea de que es enorme.
bjoi8w|Prateado e fino, com luzes na barriga para sumir de quem olha de baixo.|Plateado y fino, con luces en la panza para desaparecer desde abajo.
1wtday7|Finos e transparentes, com bico de agulha. Parecem gelo que saiu nadando.|Finos y transparentes, con pico de aguja. Parecen hielo que se fue nadando.
174d5tg|Uma fita branca de borda azul, como um cachecol na corrente.|Una cinta blanca de borde azul, como una bufanda en la corriente.
1436nci|Verde nas costas e rosa na barriga, com um brilho suave.|Verde en el lomo y rosa en la panza, con un brillo suave.
x1gt48|Um cubinho de gelo branco com pintas azuis. Duro demais para comer.|Un cubito de hielo blanco con puntos azules. Muy duro para comerlo.
sytr8n|Prateada com faixas azuis. Imóvel, e de repente sumiu.|Plateada con franjas azules. Inmóvil, y de pronto ya no está.
pufohi|Azul-claro e redondo, com olhos enormes. Encara você e não para.|Azul claro y redondo, con ojos enormes. Te mira fijo y no para.
gt8ygo|Usa um casaco de lã que segura a faca. Parece uma ovelha que caiu no mar.|Lleva un abrigo de lana que frena el cuchillo. Parece una oveja que cayó al mar.
md10ak|Preto, com uma isca azul-gelo. Quem vai ver a luz não volta.|Negro, con un señuelo azul hielo. Quien va a ver la luz no vuelve.
skrohc|Prateadinhos em cardumes apertados. Metade dos caçadores vive deles.|Plateaditos en cardúmenes apretados. Media población de cazadores vive de ellos.
such7z|Um triângulo verde-menta de borda branca.|Un triángulo verde menta de borde blanco.
1pftss0|Uma enguia azul-gelo com anéis brancos. Morde a mão de quem entra na casa dela.|Una anguila azul hielo con anillos blancos. Muerde la mano de quien entra en su casa.
11suuo2|Redondo, branco, com cara de coruja. Vira o corpo todo para ver você passar.|Redondo, blanco, con cara de búho. Gira todo el cuerpo para verte pasar.
1in3qfh|Uma lula gelada de vinte e oito metros. Avança e abraça você. Corte rápido.|Un calamar helado de veintiocho metros. Se lanza y te abraza. Corta rápido.
19vf729|Trinta metros de tubarão blindado de gelo azul. Rodeia e depois ataca.|Treinta metros de tiburón blindado de hielo azul. Rodea y luego embiste.
1yzvwut|Azul e lilás, com um bico branco. Dá para ouvir ele mastigar de longe.|Azul y lila, con un pico blanco. Se le oye masticar desde lejos.
3ammpx|Uma fita verde e violeta como as luzes do polo.|Una cinta verde y violeta como las luces del polo.
1nknb1w|Flechinhas brancas que viram todas no mesmo instante.|Flechitas blancas que giran todas al mismo instante.
1v61mth|Chato e claro como gelo. Brilha como uma poça congelada.|Plano y claro como el hielo. Brilla como un charco congelado.
14y29v2|Uma moreia pintada como granito. Só a cabeça aparece, e morde.|Una morena moteada como granito. Solo asoma la cabeza, y muerde.
1lddism|Branca e redonda, meio enterrada na neve até alguém chegar.|Blanca y redonda, medio enterrada en la nieve hasta que alguien llega.
3lt9xr|Redondo e cheio de espinhos de gelo. Nem a faca gosta dele.|Redondo y lleno de púas de hielo. Ni al cuchillo le gusta.
1xdhuzv|Marrom e sem graça, mas é o que todo o mar frio come.|Pardo y soso, pero es lo que come todo el mar frío.
x1supd|Laranja, se esquenta nas fontes de vapor. No frio fica lento e pálido.|Naranja, se calienta en los chorros de vapor. En el frío se pone lento y pálido.
13zphfb|Cinza com pintas de brasa. Fica emburrado quando precisa sair da água quente.|Gris con motas de brasa. Se enfurruña cuando debe salir del agua caliente.
unovc|Prateado e redondo. Sobe nas bolhas quentes e brilha como moeda.|Plateado y redondo. Sube en las burbujas calientes y brilla como moneda.
1y21d7c|Claro e chato como um caco de gelo. Invisível até se mexer.|Claro y plano como un trozo de hielo. Invisible hasta que se mueve.
12k1xgk|Branco com uma listra azul, sempre nervoso. Todo mundo come, por isso há tantos.|Blanco con una raya azul, siempre nervioso. Todos se lo comen, por eso hay tantos.
jin7qs|Um baiacu cinza que flutua como balão perdido. Chegue perto e vira espinho puro.|Un pez globo gris que flota como globo perdido. Acércate y es pura púa.
d2vud6|Azul-escuro, alto. O cardume vira junto como um peixe gigante.|Azul oscuro, alto. El cardumen gira junto como un pez gigante.
fs0pzi|Transparente, com a espinha azul acesa. O grupo ilumina a caverna.|Transparente, con la espina azul encendida. El grupo ilumina la cueva.
ptdjx2|Comprido e branco. Parado, e de repente em outro lugar.|Largo y blanco. Quieto, y de pronto en otro lugar.
nmj8x5|Branco com a cauda amarela, uma das poucas cores quentes daqui.|Blanco con la cola amarilla, uno de los pocos colores cálidos de aquí.
1f4oizu|Azul-céu com pontinhos de luz, como geada no sol.|Azul cielo con puntitos de luz, como escarcha al sol.
1fq08q0|Gordinho, senta na beira da fonte de vapor e esquenta as garras.|Gordito, se sienta al borde del chorro de vapor y se calienta las pinzas.
p1wv4q|Preto com uma listra laranja. Some na fumaça das fontes.|Negro con una raya naranja. Desaparece en el humo de los chorros.
19i48fh|Enorme, cinza e largo como uma porta. Você só vê quando ele levanta.|Enorme, gris y ancho como una puerta. Solo lo ves cuando se levanta.
16dj0nd|Rosa e prata. Todo pinguim e toda foca quer um.|Rosa y plata. Todo pingüino y toda foca quiere uno.
1h9fvfu|Fino como um lápis, parente do cavalo-marinho e igualmente lento.|Fino como un lápiz, pariente del caballito e igual de lento.
zts9dh|Prateado e em quantidade enorme. É por isso que os pinguins moram ali.|Plateado y en cantidades enormes. Por eso viven ahí los pingüinos.
1ya143d|Cinza com luzes verdes. O cardume parece um trem passando à noite.|Gris con luces verdes. El cardumen parece un tren de noche.
1hfla57|Tem asas claras como gelo. No susto, sai da água e plana.|Tiene alas claras como hielo. Del susto sale del agua y planea.
1chj23j|Gordinho e branco. Fuça a lama e deixa nuvenzinhas.|Gordito y blanco. Hurga en el barro y deja nubecitas.
i0ek78|Um cubinho lilás com desenhos de geada. Duro demais para comer.|Un cubito lila con dibujos de escarcha. Muy duro para comerlo.
93zvz4|Azul-acinzentada, com anéis claros nas costas como gelo de lago.|Azul grisácea, con anillos claros en el lomo como hielo de lago.
1yex6yi|Pequenininho, brilha em ondas verdes e violeta. Quase nunca solta a alga.|Pequeñito, brilla en ondas verdes y violetas. Casi nunca suelta el alga.
1glgvue|Turquesa com pintas vermelhas. O sangue dele nunca congela.|Turquesa con motas rojas. Su sangre nunca se congela.
4xknta|Do tamanho de um dedo, cheia de luzes azuis. O grupo parece um céu estrelado.|Del tamaño de un dedo, lleno de luces azules. El grupo parece un cielo estrellado.
zc24kf|Branco e chato, bate as nadadeiras como uma mariposa.|Blanco y plano, aletea como una polilla.
1dk0kuu|O maior e mais forte de todos: quarenta metros de gigante roxo. Pacífico... mais ou menos. Bata uma vez e ele vem. Só escaneie.|El más grande y fuerte de todos: cuarenta metros de gigante morado. Pacífico... más o menos. Golpéalo una vez y viene por ti. Solo escanéalo.
1y5s6kp|Meio Walkingcarni, meio Lagarto de Lava. Anda pela ilha e ignora você até ser cortado.|Mitad Walkingcarni, mitad Lagarto de Lava. Camina por la isla y te ignora hasta que lo cortas.
11c16tz|Pequeno, rápido e verde. O cardume brilha como esmeraldas.|Pequeño, rápido y verde. El cardumen brilla como esmeraldas.
mpl40o|Azul-gelo na cabeça, laranja na cauda. Vive onde o quente encontra o frio.|Azul hielo en la cabeza, naranja en la cola. Vive donde el calor se junta con el frío.
1emyiz5|Um lado com pintas vermelhas, o outro azuis. Nem ele sabe qual prefere.|Un lado con motas rojas, el otro azules. Ni él sabe cuál prefiere.
95l3f6|Laranja com pintas de gelo e cauda azul enrolada.|Naranja con motas de hielo y cola azul enroscada.
1sq9biy|Larga e clara com pintas laranja. Vive bem no quente e no frio.|Ancha y clara con motas naranjas. Vive bien en el calor y en el frío.
e217pu|Três listras: verde, laranja e azul, uma para cada lado do planeta.|Tres rayas: verde, naranja y azul, una por cada lado del planeta.
59f4qq|Violeta e pequeno, segue o Gigantaur. Viu muitos? Ele está perto.|Violeta y pequeño, sigue al Gigantaur. ¿Ves muchos? Él anda cerca.
7y13ic|Redondo e chato. Gire e ele fica vermelho, verde, violeta.|Redondo y plano. Al girar se ve rojo, verde, violeta.
jul0fh|Cor de pôr do sol, rosa e violeta. Passa como um dardo.|Color atardecer, rosa y violeta. Pasa como un dardo.
939wdx|Pisca em verde, laranja e azul para quem chega perto.|Destella en verde, naranja y azul a quien se acerca.
1p40jqh|Uma caixinha dourada com desenhos de sol. Dura demais para comer.|Una cajita dorada con dibujos de sol. Muy dura para comerla.
ctgiiz|Comprido e transparente, com bico de agulha. Só se vê a espinha e os olhos.|Largo y transparente, con pico de aguja. Solo se ven la espina y los ojos.
1qsouhg|Laranja na frente, azul-gelo atrás. Vive na fronteira.|Naranja delante, azul hielo detrás. Vive en la frontera.
1qtr7tt|Uma enguia cinza com pintas brancas e borda violeta. Nunca tem pressa.|Una anguila gris con motas blancas y borde violeta. Nunca tiene prisa.
1it17zl|Verde-oliva, com guelras que parecem musgo.|Verde oliva, con branquias que parecen musgo.
1plcuw4|Grande, lento e azul-escuro com pintinhas, como o céu à noite. Encara você.|Grande, lento y azul oscuro con motitas, como el cielo de noche. Te mira fijo.
18lbira|Prateado de nadadeiras violeta, sempre com pressa.|Plateado de aletas violetas, siempre con prisa.
10x8haf|Um baiacu rosa de pintas que incha no susto. Não coma.|Un pez globo rosa con motas que se infla del susto. No lo comas.
17bhey2|Escuro, com luzes verdes, laranja ou azuis. Ilumina o fundo do planeta todo.|Oscuro, con luces verdes, naranjas o azules. Ilumina el fondo de todo el planeta.
1stezc3|Cabeça amarela, corpo verde, cauda azul. Limpa os peixes maiores.|Cabeza amarilla, cuerpo verde, cola azul. Limpia a los peces grandes.
at7hzw|Grande, de pintas marrons e um bigodinho no queixo. O pescador se espanta de ver um.|Grande, con manchas pardas y un bigotito en el mentón. El pescador se sorprende de ver uno.
1rd4cx0|Rápida, de barriga prateada e listras onduladas.|Rápida, de panza plateada y rayas onduladas.
9poj1b|Pequenininha, em cardumes gigantes. Sob ataque, vira uma bola brilhante.|Pequeñita, en cardúmenes gigantes. Si la atacan, forma una bola brillante.
4rsr4q|Amarelo e branco com cinco listras, como um sargento. Defende seu cantinho.|Amarillo y blanco con cinco rayas, como un sargento. Defiende su rincón.
m1rcnz|Azul-real com cauda amarela. Simpático e esquecido.|Azul real con cola amarilla. Simpático y olvidadizo.
1m408xm|Verde, azul e rosa. Morde o coral e faz areia branca.|Verde, azul y rosa. Muerde el coral y lo vuelve arena blanca.
1usnqlm|Comprida, prateada e cheia de dentes. Encara, mas deixa você em paz.|Larga, plateada y llena de dientes. Te mira fijo, pero te deja en paz.
4nrf37|Deita na areia e muda de cor. Os dois olhos do mesmo lado.|Se echa en la arena y cambia de color. Los dos ojos del mismo lado.
lx4feh|Listras vermelhas e uma juba de espinhos. Bonito, mas queima.|Rayas rojas y una melena de espinas. Bonito, pero pica.
1k8xoe0|Verde e grossa, sempre de boca aberta. Não é raiva: ela respira assim.|Verde y gruesa, siempre con la boca abierta. No es enojo: así respira.
1huzfhp|Prateado e alto. O favorito do pescador.|Plateado y alto. El favorito del pescador.
1a668sn|Amarelo-limão inteiro. Brilha no recife.|Amarillo limón entero. Brilla en el arrecife.
zo5vaf|Dourado com pintas marrons. O pai carrega os ovos.|Dorado con manchas marrones. El padre lleva los huevos.
9mbe0i|Mais larga que um carro, voa na água comendo plâncton. Inofensiva.|Más ancha que un auto, vuela en el agua comiendo plancton. Inofensiva.
frq3h8|Cinza, em cardumes que parecem fumaça.|Gris, en cardúmenes que parecen humo.
y0ddc|Vermelho-escuro com a borda acesa, como carvão soprado.|Rojo oscuro con el borde encendido, como carbón soplado.
9dnpom|Amarelo igual à pedra de enxofre, até pular.|Amarillo igual que la roca de azufre, hasta que salta.
18eyla9|Preta com pintas laranja. Levanta cinza por onde passa.|Negra con motas naranjas. Levanta ceniza por donde pasa.
1qeuebv|Preto com anéis laranja acesos.|Negro con anillos naranjas encendidos.
efn9pn|Laranja e cheia de dentes. Rápida, curiosa e só come peixinho.|Naranja y llena de dientes. Rápida, curiosa y solo come pececitos.
j2kqii|Uma caixa preta de pintas acesas, blindada como lava fria.|Una caja negra de motas encendidas, blindada como lava fría.
16r3kkn|Uma enguia gorda e preta com pintas laranja, sempre numa fenda.|Una anguila gorda y negra con motas naranjas, siempre en una grieta.
146lsm0|Cinza. Com medo, solta tinta preta como fumaça.|Gris. Con miedo, suelta tinta negra como humo.
1vkk3xn|Dourado. Limpa os peixes maiores do campo.|Dorado. Limpia a los peces grandes de la pradera.
oqysxz|Cinza-azulado, com anticongelante no sangue.|Gris azulado, con anticongelante en la sangre.
1kxtbd1|Pequenininha e azul-gelo. O cardume vira como um bando de pássaros.|Pequeñita y azul hielo. El cardumen gira como una bandada.
13wmxvk|Branca com flocos de neve azuis. Só se vê quando se mexe.|Blanca con copos de nieve azules. Solo se ve cuando se mueve.
1nh2hbb|Azul-céu de cauda branca.|Azul cielo de cola blanca.
wwbvoa|Uma moreia pálida que mora em buracos do iceberg.|Una morena pálida que vive en agujeros del iceberg.
133ur8b|Branco e coberto de cristais, como um galho com geada.|Blanco y cubierto de cristales, como una rama con escarcha.
hyrorc|Do verde ao violeta, como a aurora. Limpa os peixes maiores.|Del verde al violeta, como la aurora. Limpia a los peces grandes.
3wcep0|Escuro, com fileiras de luzes azuis.|Oscuro, con filas de luces azules.
45lwaf|Três faixas: verde, laranja e azul. Vive em qualquer lado.|Tres franjas: verde, naranja y azul. Vive en cualquier lado.
1cbdag3|Pequenininha e prateada. Na luz, o cardume vira um arco-íris.|Pequeñita y plateada. Con la luz, el cardumen se vuelve un arcoíris.
1pd029s|Violeta com pintas claras, da cor do Gigantaur. Dizem que são parentes.|Violeta con motas claras, del color del Gigantaur. Dicen que son parientes.
8t6q1u|Metade laranja, metade azul-gelo, bem no meio.|Mitad naranja, mitad azul hielo, justo por la mitad.
1ermvqf|Só vive onde dois lados do planeta se encontram.|Solo vive donde se juntan dos lados del planeta.
1o3lvoq|Uma moreia cinza-tempestade de nadadeiras violeta.|Una morena gris tormenta de aletas violetas.
i7qddr|Retalhos verdes, laranja e azuis. Não decidiu de que lado é.|Parches verdes, naranjas y azules. No decidió de qué lado es.
13szkgn|Transparente, faz arco-íris ao nadar.|Transparente, hace arcoíris al nadar.
148eumt|Uma caixinha verde que brilha como luz de abajur.|Una cajita verde que brilla como lamparita.
157lnf9|Roxa, com duas presas enormes. Só dente e nenhuma educação.|Morada, con dos colmillos enormes. Puro diente y nada de modales.
1rc8eth|Chato, com pintas douradas em forma de estrela.|Plano, con motas doradas en forma de estrella.
1n67tem|Enorme e violeta, mansa como o Gigantaur.|Enorme y violeta, mansa como el Gigantaur.
xrbx61|O maior animal que já viveu na Terra: vinte e quatro metros. Canta, come camarãozinho e ignora você. Não bata nela.|El animal más grande que ha vivido en la Tierra: veinticuatro metros. Canta, come camaroncitos y te ignora. No la golpees.
eb25zy|Dezesseis metros e uma cabeça quadrada. Caça lulas gigantes no fundo. Deixa você em paz se não apanhar.|Dieciséis metros y una cabeza cuadrada. Caza calamares gigantes en lo profundo. Te deja en paz si no la golpeas.
diz7wg|Quinze metros de pedra queimada e dentes de brasa. Não espera apanhar: se vê você, vem.|Quince metros de roca quemada y dientes de brasa. No espera a que lo golpees: si te ve, viene.
khzjyw|Quatorze metros, mandíbula de geleira quebrada. Sobe do escuro atrás de qualquer um.|Catorce metros, mandíbula de glaciar roto. Sube de la oscuridad por cualquiera.
9vsvlz|Dezesseis metros: metade fogo, metade gelo. Ataca tudo o que vê.|Dieciséis metros: mitad fuego, mitad hielo. Ataca todo lo que ve.
dlausi|Uma baleia de doze metros com cristais nas costas que fazem arco-íris. Calma, se você não bater nela.|Una ballena de doce metros con cristales en el lomo que hacen arcoíris. Tranquila, si no la golpeas.
1d0i8q4|Cor de ferrugem. Senta nos restos do naufrágio.|Color óxido. Se sienta en los restos del naufragio.
18eo59y|Cinza-aço com um zigue-zague amarelo. Passa como faísca.|Gris acero con un zigzag amarillo. Pasa como chispa.
mikbkl|Verde-oliva, listrado como a alga. Belisca folhas o dia todo.|Verde oliva, rayado como el alga. Picotea hojas todo el día.
1gt7f7c|Um baiacu cor de cano velho, com manchas verdes.|Un pez globo color tubería vieja, con manchas verdes.
1skyhg6|Escura com pintas de ferrugem. Parece uma chapa velha, até sair voando.|Oscura con motas de óxido. Parece una placa vieja, hasta que se va.
naiwsk|Cinza, com rebites. Enrola a cauda na sucata.|Gris, con remaches. Enrosca la cola en la chatarra.
1p03c3s|Transparente, brilha como os cristais onde vive.|Transparente, brilla como los cristales donde vive.
9vaj57|Preto, de boca enorme e uma fileira de luzes verdes. Espera.|Negro, de boca enorme y una fila de luces verdes. Espera.
1lzm80j|Pretinho com uma brasa por dentro. Faz o campo cintilar.|Negrito con una brasa por dentro. Hace titilar el campo.
8kb598|Cinza-claro e furadinho. Boia tanto que quase nem nada.|Gris claro y agujereado. Flota tanto que casi no nada.
s69j49|Alto, vermelho e amarelo, como uma chaminha.|Alto, rojo y amarillo, como una llamita.
17c6j4|Preta como fuligem, deixa um rastro de cinza.|Negra como hollín, deja un rastro de ceniza.
z02n00|Amarelo vivo, em nuvens sobre o enxofre.|Amarillo vivo, en nubes sobre el azufre.
aob230|Comprido e laranja, com a ponta do bico acesa.|Largo y naranja, con la punta del pico encendida.
12sjkym|Cinza de nadadeiras laranja, quase invisível nas cinzas.|Gris de aletas naranjas, casi invisible en la ceniza.
abyjjr|Grande, pesado e vermelho-marrom. Fica emburrado olhando.|Grande, pesado y pardo rojizo. Te mira enfurruñado.
13l9qac|Branquinho. Você vê os olhos pretos antes do resto.|Blanquito. Ves los ojos negros antes que el resto.
1uyj940|Fina e azul-clara. Fica pendurada fingindo ser gelo.|Fina y azul clara. Se cuelga fingiendo ser hielo.
2khklg|Alto e branco de listras azuis, como vidro fosco.|Alto y blanco de rayas azules, como vidrio esmerilado.
1d2r5v|Prateado com pintas de neve, em grupos grandes.|Plateado con motas de nieve, en grupos grandes.
7h2sxg|Azul-claro. Chegue perto e vira uma bola de gelo com espinhos.|Azul claro. Acércate y se vuelve una bola de hielo con púas.
10afgem|Branco e transparente. Só os olhos entregam.|Blanco y transparente. Solo lo delatan los ojos.
19bauec|Comprido e fino, brilha verde e violeta.|Largo y fino, brilla verde y violeta.
1d6w6ne|Grande, lento, com pintas brancas. Mora debaixo do iceberg.|Grande, lento, con motas blancas. Vive bajo el iceberg.
2owzbm|Parece pintado por uma criança. Resmunga quando está bravo.|Parece pintado por un niño. Gruñe cuando se enoja.
12gimjn|Azul e prata, aos milhares. O avô do pescador já pegava estes.|Azul y plata, por miles. El abuelo del pescador ya los pescaba.
103abp5|Pintado. Com medo, engole água e vira uma bola de espinhos.|Moteado. Con miedo, traga agua y se vuelve una bola de púas.
6fqrec|Azul elétrico e amarelo, com uma coroinha. O mais bonito do recife, e sabe disso.|Azul eléctrico y amarillo, con una coronita. El más bonito del arrecife, y lo sabe.
123i4ix|Chata e marrom, enterrada só com os olhos de fora. Não mexa com ela.|Plana y marrón, enterrada con solo los ojos afuera. No la molestes.
l900v8|Laranja vivo. Expulsa todo mundo do seu cantinho, até você.|Naranja vivo. Echa a todos de su rincón, hasta a ti.
cpkov|Azul com uma listra preta. Limpa dentes de peixe grande. Tem fila.|Azul con una raya negra. Limpia dientes de peces grandes. Hay fila.
lwuhlx|Grande e azul-escuro, com uma espada no nariz. Dos mais rápidos do mar.|Grande y azul oscuro, con una espada en la nariz. De los más rápidos del mar.
c1u9ey|Cabeça verde, meio laranja, cauda azul: um pouco de cada lado.|Cabeza verde, centro naranja, cola azul: un poco de cada lado.
1iusrvl|Violeta e pequenininho. Pula na areia de todos os lados.|Violeta y pequeñito. Salta en la arena de todos los lados.
79jmce|Asas brancas como vapor. Plana na neblina entre o quente e o frio.|Alas blancas como vapor. Planea en la niebla entre el calor y el frío.
2d0raw|Verde, laranja e azul, como um piso de mosaico que nada.|Verde, naranja y azul, como un piso de mosaico que nada.
15dzdg7|Uma enguia que ondula em verde e violeta.|Una anguila que ondula en verde y violeta.
vp7032|Dourado e gordinho, com a cauda de borda acesa.|Dorado y gordito, con la cola de borde encendido.
10h7wi6|Roxo: pintas laranja de um lado, azuis do outro.|Morado: motas naranjas de un lado, azules del otro.
1rrms7d|Brilha em todas as cores. O grupo parece purpurina.|Brilla en todos los colores. El grupo parece purpurina.
1w2wyf4|Usa uma lata velha como casa. Leva para todo lado.|Usa una lata vieja como casa. La lleva a todas partes.
kumlz1|Da cor exata da ferrugem. Se esconde em canos e caça caranguejos.|Del color exacto del óxido. Se esconde en tubos y caza cangrejos.
9xdqz|Tem algas no casco. Para de nadar e some na floresta.|Tiene algas en el caparazón. Deja de nadar y desaparece en el bosque.
1surujw|Comprida, fina e rosada. Dispara em grupinhos.|Largo, fino y rosado. Sale disparado en grupitos.
2jxohy|Preto com as juntas laranja acesas. Corre nas pedras quentes.|Negro con las articulaciones naranjas. Corre por las rocas calientes.
lf5lqj|Cinza, enterrado nas cinzas só com os olhos de fora.|Gris, enterrado en la ceniza con solo los ojos afuera.
nd2gbp|Casco preto rachado de laranja, como pedra saída do fogo.|Caparazón negro agrietado en naranja, como piedra salida del fuego.
kpka7z|Vermelha. No susto, acende laranja como um sinalizador.|Rojo. Del susto se enciende naranja como una bengala.
r3jzit|Vermelho, mora numa concha emprestada. Cresceu? Troca por outra.|Rojo, vive en una concha prestada. ¿Creció? Busca otra.
1qcjusn|Esperto: muda de cor num piscar e abre potes. Olha para você também.|Listo: cambia de color en un parpadeo y abre frascos. También te observa.
1jyo5n7|Grande, cabeçuda e marrom. Viaja milhares de quilômetros e volta à praia onde nasceu.|Grande, cabezona y marrón. Viaja miles de kilómetros y vuelve a la playa donde nació.
1ruc13j|Conversa com as outras mudando as cores da pele.|Habla con los demás cambiando los colores de su piel.
a8pl98|Branco, de pernas espinhosas. Frio como a água.|Blanco, de patas espinosas. Frío como el agua.
pzy7io|Azul-claro e transparente. Brilha quando caça.|Azul claro y transparente. Brilla cuando caza.
1ynguyh|Branca, com casco de monte de neve e muita gordura contra o frio.|Blanca, con caparazón de montón de nieve y mucha grasa contra el frío.
2gooti|Grande e azul-clara. À noite sobe em grupos que brilham.|Grande y azul claro. De noche sube en grupos que brillan.
1ajgj67|Uma garra laranja e uma azul. Briga com as duas.|Una pinza naranja y una azul. Pelea con las dos.
19mn0f1|Violeta, com pintas que mudam do verde ao laranja e ao azul.|Violeta, con motas que cambian de verde a naranja y a azul.
ov2sko|Casco de cristal que espalha arco-íris.|Caparazón de cristal que reparte arcoíris.
1uq7kv8|Laranja em cima, azul-gelo embaixo. Pisca as duas no susto.|Naranja arriba, azul hielo abajo. Destella ambos del susto.
1odattx|Laranja-ferrugem. Vira uma bola de espinhos E dá choque. Não abrace.|Naranja óxido. Se vuelve una bola de púas Y da descargas. No lo abraces.
kluf88|Finge ser sucata velha. Você só vê quando está em cima dele.|Finge ser chatarra vieja. Solo lo ves cuando estás encima.
1iy1rpn|Boca redonda que atira bolhas, como uma pistolinha de água.|Boca redonda que dispara burbujas, como una pistolita de agua.
ny8i6|Chato e cinza, igual ao chão. Foge numa nuvenzinha.|Plano y gris, igual que el suelo. Huye en una nubecita.
16rg046|Amarelo e com cheiro de enxofre. No susto, solta veneno: saia da nuvem.|Amarillo y con olor a azufre. Del susto suelta veneno: sal de la nube.
12dnrfs|Parado e escuro, e de repente um clarão laranja que atordoa você.|Quieto y oscuro, y de pronto un destello naranja que te aturde.
gj58kd|Existe de verdade e é igual a uma pedra. O peixe mais venenoso do mundo.|Existe de verdad y es igual que una piedra. El pez más venenoso del mundo.
xvdltt|Existe de verdade. Com medo, vira uma bola de espinhos que ninguém morde.|Existe de verdad. Con miedo, se vuelve una bola de púas que nadie muerde.
1bvao9w|Existe de verdade: derruba insetos com jatos de água. Aqui atira bolhas em você.|Existe de verdad: derriba insectos con chorros de agua. Aquí te dispara burbujas.
ijrzo8|As nadadeiras piscam verde e rosa. Difícil saber onde ele está.|Sus aletas parpadean en verde y rosa. Difícil saber dónde está.
ehs9e0|Chato e transparente, congela contra o gelo. Invisível até disparar.|Plano y transparente, se congela contra el hielo. Invisible hasta que huye.
1g7xd6d|Branco e tão rápido que desvia antes de você tentar.|Blanco y tan rápido que esquiva antes de que lo intentes.
jrtxh5|Tem garras na cara. Não foge: vem até você e belisca.|Tiene pinzas en la cara. No huye: viene hasta ti y te pellizca.
147xzr7|Um baiacu de cristal cheio de arco-íris. Encoste e leva um choque colorido.|Un pez globo de cristal lleno de arcoíris. Tócalo y te da una descarga de colores.
4a2w5m|Ferve a água em volta. Nadar do lado dele dói.|Hierve el agua a su alrededor. Nadar a su lado duele.
o2ggn|Preto e quase invisível. Fica parado e explode num clarão roxo.|Negro y casi invisible. Se queda quieto y estalla en un destello morado.
vzuugw|Meio arraia, meio sapo. A língua pega peixinhos, e às vezes suas ferramentas.|Mitad raya, mitad rana. Su lengua atrapa pececitos, y a veces tus herramientas.
9b5oou|Branco e redondo, cresce quanto mais come. Não dá para matar, só fugir.|Blanco y redondo, crece cuanto más come. No se puede matar, solo huir.
10fs636|Prateado, com um sininho na cabeça. Gosta de você e segue você. Se um leviatã chega, toca alto sem parar. Nunca ataca.|Plateado, con una campanita en la cabeza. Le caes bien y te sigue. Si llega un leviatán, suena fuerte sin parar. Nunca ataca.
yvofce|Azul, grande e amigo. Segure nele [E]: ele incha como balão e leva você à superfície. Depois descansa um pouco. Nunca ataca.|Azul, grande y amistoso. Agárralo [E]: se infla como globo y te lleva a la superficie. Luego descansa un poco. Nunca ataca.
nffc60|Azul e prata, salta do mar e plana por metros. Olhe para cima e veja.|Azul y plata, salta del mar y planea varios metros. Mira arriba y lo verás.
1ob68wk|Cor de lata enferrujada, com asas de cobre que brilham como moedas.|Color lata oxidada, con alas de cobre que brillan como monedas.
l73b9s|Preto de asas vermelhas acesas. Plana como faísca de fogueira.|Negro de alas rojas encendidas. Planea como chispa de fogata.
1572xwa|Branco de asas de gelo. Plana sobre o mar congelado.|Blanco de alas de hielo. Planea sobre el mar helado.
13becrq|Violeta. No ar, as asas mostram todas as cores do arco-íris.|Violeta. En el aire, sus alas muestran todos los colores del arcoíris.
77qqbr|Uma lança no nariz e uma vela nas costas. O peixe mais rápido da Terra.|Una lanza en la nariz y una vela en el lomo. El pez más rápido de la Tierra.
1se6y7o|Vela de metal com rebites e um raio amarelo de cada lado. Você ouve antes de ver.|Vela de metal con remaches y un rayo amarillo a cada lado. Lo oyes antes de verlo.
1urmfeh|Vela metade preta, metade dourada, como um eclipse.|Vela mitad negra, mitad dorada, como un eclipse.
1eckw9a|Vela de lava rachada. Caça batendo com a espada do nariz.|Vela de lava agrietada. Caza a golpes con la espada de su nariz.
l8ddp4|Pequeno, com nadadeiras demais, azuis e vermelhas. Abre tudo quando alguém chega.|Pequeño, con aletas de sobra, azules y rojas. Las abre todas cuando alguien llega.
xxmj7o|Preto com véus do laranja ao amarelo. Parece uma fogueirinha na água.|Negro con velos del naranja al amarillo. Parece una fogata bajo el agua.
kiq2sg|Azul-escuro com pontinhos brancos e um véu comprido. Leva as estrelas com ele.|Azul oscuro con puntitos blancos y un velo largo. Lleva las estrellas consigo.
kpbmh9|Pálido, com véus de renda como geada. Parece feito de neve.|Pálido, con velos de encaje como escarcha. Parece hecho de nieve.
1ast11f|Ferrugem e creme, com espinhos de engrenagem. Orgulhoso e lento, mas queima.|Óxido y crema, con espinas de engranaje. Orgulloso y lento, pero pica.
3wvd3t|Alto, branco e azul, com pontas de floco de neve.|Alto, blanco y azul, con puntas de copo de nieve.
11ejcqv|Pesado, de cabeça chata e bigodes. Come quase tudo.|Pesado, de cabeza plana y bigotes. Come casi de todo.
bz5cjt|Cinza-aço com rebites e bigodes de cobre. Fuça a sucata o dia todo.|Gris acero con remaches y bigotes de cobre. Hurga en la chatarra todo el día.
9eeny5|Preto, com bigodes acesos como fósforos.|Negro, con bigotes encendidos como fósforos.
hxvsgl|Gordo e pálido, com barba de velhinho. Nunca tem pressa.|Gordo y pálido, con barba de viejito. Nunca tiene prisa.
1pcm5sg|Escuro como o fundo, com bigodes violeta. Anda pelo tato.|Oscuro como el fondo, con bigotes violetas. Anda al tacto.
w86ak9|Branco com duas faixas pretas e uma fita branca que voa atrás.|Blanco con dos franjas negras y una cinta blanca que ondea detrás.
jl05vm|Listrado como fita de aviso, com uma fita comprida atrás.|Rayado como cinta de advertencia, con una cinta larga detrás.
2ofec5|Preto com faixas laranja, puxando uma fita de fogo.|Negro con franjas naranjas, arrastrando una cinta de fuego.
nxxqyq|Branco e azul-gelo, com uma fita clara como gelo.|Blanco y azul hielo, con una cinta clara como hielo.
1q9m3e5|Metade dourado, metade violeta, com duas fitas: uma para cada sol.|Mitad dorado, mitad violeta, con dos cintas: una por cada sol.
19wadjo|Seis metros de fita prateada com crista vermelha. Fica em pé no fundo. Manso.|Seis metros de cinta plateada con cresta roja. Flota de pie en lo profundo. Manso.
1w1z5um|Uma fita de cobre velho com crista laranja, como um cabo solto.|Una cinta de cobre viejo con cresta naranja, como un cable suelto.
1wc3als|Preto, com a crista em chamas. De longe parece uma rachadura de lava.|Negro, con la cresta en llamas. De lejos parece una grieta de lava.
1x135iy|Seis metros de azul-claro sob o gelo. Tão lento que parece congelado.|Seis metros de azul claro bajo el hielo. Tan lento que parece congelado.
w1r2cu|A crista brilha verde e violeta. Dizem que ver um dá sorte.|Su cresta brilla verde y violeta. Dicen que ver uno da suerte.
1fy42v|Parece um vitral laranja e azul. Tímido, sai ao anoitecer.|Parece un vitral naranja y azul. Tímido, sale al anochecer.
15zfw73|Bigodes E uma luz na cabeça. O peixinho vem ver a luz, e fim.|Bigotes Y una luz en la cabeza. El pececito viene a ver la luz, y fin.
ugen36|Exagerado: uma fita de seda E um véu enorme, tudo rosa.|Exagerado: una cinta de seda Y un velo enorme, todo rosa.
1cxthnp|Preto, branco e amarelo, com uma fita maior que ele. Sempre em pares.|Negro, blanco y amarillo, con una cinta más larga que él. Siempre en pareja.
1sm4vxp|Redondo, chato e quase do seu tamanho. De sangue quente, por isso é rápido no frio.|Redondo, plano y casi de tu tamaño. De sangre caliente, por eso es rápido en el frío.
1kxt5kw|Enterrado na areia, olhos no topo da cabeça, boca mal-humorada. Algo passa: glup.|Enterrado en la arena, ojos sobre la cabeza, boca malhumorada. Algo pasa: glup.
yzp5pc|Seis metros de aço com uma crista elétrica. Não persegue ninguém, mas se apanhar dá choque.|Seis metros de acero con una cresta eléctrica. No persigue a nadie, pero si lo golpeas da descargas.
1jvbntw|Uma enguia preta com crista laranja e espinhos. Morde quem fica no caminho.|Una anguila negra con cresta naranja y espinas. Muerde a quien se cruza.
qdpj08|Um peixe-voador com asas de faíscas. Quem agarra leva choque.|Un pez volador con alas de chispas. Quien lo agarra recibe una descarga.
fst87h|Brilhante como espelho. O cardume salta e pisca como moedas no ar.|Brillante como espejo. El cardumen salta y destella como monedas al aire.
116gx2c|Uma bolinha de neve vestida de noiva. No susto vira uma bola fofa.|Una bolita de nieve vestida de novia. Del susto se vuelve una bola esponjosa.
1kmme86|Listrado como tigre, da cabeça à cauda. Pequeno, bravo e orgulhoso.|Rayado como tigre, de la cabeza a la cola. Pequeño, fiero y orgulloso.
n0i1gw|Transparente com um brilho azul. O grupo parece fantasmas.|Transparente con un brillo azul. El grupo parece fantasmas.
10zn4cm|Vermelho-escuro com véus de borda dourada. Parece uma joia, e sabe disso.|Rojo oscuro con velos de borde dorado. Parece una joya, y lo sabe.
81u12h|Enterrado nas pedrinhas, olhando para cima. Já pisaram nele achando que era um parafuso.|Enterrado en la grava, mirando arriba. Más de uno lo pisó creyendo que era un tornillo.
1dvp8e8|Azul-claro, com bigodes e uma fita branca que acena como bandeira.|Azul claro, con bigotes y una cinta blanca que ondea como bandera.
qi76xf|Uma caixa amarela com chifres de vaca. Péssimo de curva.|Una caja amarilla con cuernos de vaca. Pésimo para girar.
1y7lr67|Cinza-azulado, com um chifre na testa. Talvez seja só para se mostrar.|Gris azulado, con un cuerno en la frente. Quizá solo sea para presumir.
re2875|Um peixe que anda: tem dedinhos no queixo e asas azuis abertas.|Un pez que camina: tiene deditos en el mentón y alas azules abiertas.
f5ub9f|Parece uma esponja rosa. Acena uma isca e engole num piscar.|Parece una esponja rosa. Agita un señuelo y traga en un parpadeo.
11u90zc|Mais alto que comprido. Curioso, vem ver você de perto.|Más alto que largo. Curioso, viene a verte de cerca.
1ph133e|Redondo e chato, com linhas turquesa e vermelhas, como um prato pintado.|Redondo y plano, con líneas turquesa y rojas, como un plato pintado.
1ohfwc6|Gordo, branco de bolas pretas, com beiços enormes. Parece que vai dar um beijo.|Gordo, blanco con lunares negros, de labios enormes. Parece que va a darte un beso.
1pzfs7o|Enorme, preguiçoso, cor de ferro velho. Engole tudo o que cabe na boca.|Enorme, perezoso, color hierro viejo. Traga todo lo que le cabe en la boca.
sxp70i|Fino, com as costas acesas. Sempre com pressa.|Fino, con el lomo encendido. Siempre con prisa.
1lgvyog|Mora num buraco do gelo e põe a cabeça para fora. Chegue perto e ele some.|Vive en un agujero del hielo y asoma la cabeza. Acércate y desaparece.
143o03e|Focinho de porco para fuçar a areia e um moicano nas costas.|Hocico de cerdo para hurgar la arena y un mohawk en el lomo.
9icmr6|Forma de machado, olhos para cima e luzes na barriga que escondem a sombra.|Forma de hacha, ojos hacia arriba y luces en la panza que ocultan su sombra.
islmzp|Espia do buraco com sobrancelhas de pena e cara de preocupado.|Espía desde su agujero con cejas de pluma y cara de preocupado.
dqzyi1|Cava uma toca e empilha sucata na porta. Siga os parafusos arrumadinhos.|Cava una madriguera y apila chatarra en la puerta. Sigue los tornillos ordenados.
q9cf1i|Pequeno, de costas azuis. Anda desajeitado, mas na água é um torpedo.|Pequeño, de lomo azul. Camina torpe, pero en el agua es un torpedo.
zncvk7|Grande e preto, com penas amarelas nos olhos. O chefe da ilha.|Grande y negro, con plumas amarillas en los ojos. El jefe de la isla.
1xop7tg|Preto como tinta. Na neve aparece de longe, então fica no escuro.|Negro como tinta. En la nieve se ve de lejos, así que vive en lo oscuro.
j9w2wb|Uma bola de neve peluda que nada. O pelo esquenta e protege dos golpes.|Una bola de nieve peluda que nada. El pelo abriga y protege de los golpes.
1ebh4tn|O rustjaw de Vireth: louco por sucata como os outros, mas vermelho-sangue.|El rustjaw de Vireth: loco por la chatarra como los demás, pero rojo sangre.
85jfh9|O rustjaw de Frostmere, com casaco de pelo branco. Igual de feroz, só que mais fofo.|El rustjaw de Frostmere, con abrigo de pelo blanco. Igual de feroz, solo que más esponjoso.
`;
})(window.SL);
