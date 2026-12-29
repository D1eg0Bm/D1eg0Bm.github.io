// Solo platos cuya foto corresponde de verdad a la receta. El resto enseña sus ingredientes.
// Fotos de platos de Wikimedia Commons: [título, autor, licencia, página, enlace a la licencia]
// Creadas con IA a partir de cada receta
const IA = 'contramuslo-horno ensalada-pollo pavo-boniato coliflor-pollo risotto crema-pavo bolonesa ternera-plancha guiso-ternera hamburguesa pollo-arroz tostas-sardinillas pollo-curry wok-pollo fajitas';
export const FOTOS = {
  ...Object.fromEntries(IA.split(' ').map(k => [k, null])),
  'berenjena-rellena': ["-2015-12-13 Lamb-stuffed aubergines with Moorish spices and Manchego cheese, Trimingham, Norfolk (3)", "Kolforn", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:-2015-12-13_Lamb-stuffed_aubergines_with_Moorish_spices_and_Manchego_cheese,_Trimingham,_Norfolk_(3).JPG", "https://creativecommons.org/licenses/by-sa/4.0"],
  'chili': ["Chili con carne (5034005470)", "cyclonebill from Copenhagen, Denmark", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Chili_con_carne_(5034005470).jpg", "https://creativecommons.org/licenses/by-sa/2.0"],
  'merluza-verde': ["Merluza en salsa a la vasca", "Juan Emilio Prades Bel", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Merluza_en_salsa_a_la_vasca.jpg", "https://creativecommons.org/licenses/by-sa/4.0"],
  'sardinas-ensalada': ["Sardines (7566284228)", "Selena N. B. H. from Fayetteville, USA", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Sardines_(7566284228).jpg", "https://creativecommons.org/licenses/by/2.0"],
  'gambas-espagueti': ["Spaghetti with agretti and shrimps (33072545290)", "Luca Nebuloni", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Spaghetti_with_agretti_and_shrimps_(33072545290).jpg", "https://creativecommons.org/licenses/by/2.0"],
  'lentejas': ["Bowl of lentil soup with green and red lentils", "Whoisjohngalt", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Bowl_of_lentil_soup_with_green_and_red_lentils.jpg", "https://creativecommons.org/licenses/by-sa/4.0"],
  'huevos-tomate': ["Cuciniello foggiano", "Harmonide", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Cuciniello_foggiano.jpg", "https://creativecommons.org/licenses/by-sa/4.0"],
  'prep-gazpacho': ["Gazpacho (4826276524)", "cyclonebill from Copenhagen, Denmark", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Gazpacho_(4826276524).jpg", "https://creativecommons.org/licenses/by-sa/2.0"],
  'd-tostada-jamon': ["Pa amb tomàquet y paletilla de jamón", "Boca Dorada", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Pa_amb_tom%C3%A0quet_y_paletilla_de_jam%C3%B3n.jpg", "https://creativecommons.org/licenses/by-sa/2.0"],
  'd-tostada-huevo': ["Avocado toast", "Pequeño mar", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Avocado_toast.jpg", "https://creativecommons.org/licenses/by-sa/4.0"],
  'd-griego': ["Yogurt parfait with granola and blueberries in shot glasses with silverware spoons (17098581522)", "Personal Creations", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Yogurt_parfait_with_granola_and_blueberries_in_shot_glasses_with_silverware_spoons_(17098581522).jpg", "https://creativecommons.org/licenses/by/2.0"],
  'm-bocadillo': ["6 inch Subway turkey sandwich - September 2022 - Sarah Stierch", "Missvain", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:6_inch_Subway_turkey_sandwich_-_September_2022_-_Sarah_Stierch.jpg", "https://creativecommons.org/licenses/by/4.0"],
  'prep-tortilla': ["Estudio - Tortilla Española", "Tamorlan", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Estudio_-_Tortilla_Espa%C3%B1ola.JPG", "https://creativecommons.org/licenses/by-sa/3.0"],
  'bol-salmon': ["Salmon Poke Bowl (S) with Spicy mayo sauce - Kitokito", "Andy Li", "CC0", "https://commons.wikimedia.org/wiki/File:Salmon_Poke_Bowl_(S)_with_Spicy_mayo_sauce_-_Kitokito.jpg", "http://creativecommons.org/publicdomain/zero/1.0/deed.en"],
  'prep-lentejas': ["Fakes - Kouzina 2025-06-02", "Andy Li", "CC0", "https://commons.wikimedia.org/wiki/File:Fakes_-_Kouzina_2025-06-02.jpg", "http://creativecommons.org/publicdomain/zero/1.0/deed.en"],
  'd-avena': ["Banana oatmeal 2", "Shisma", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Banana_oatmeal_2.jpg", "https://creativecommons.org/licenses/by/4.0"],
  'd-batido': ["Berry Parfait, Chick-fil‐A, Northern Blvd", "Elyaqim Mosheh Adam אליקים משה אדם", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Berry_Parfait,_Chick-fil%E2%80%90A,_Northern_Blvd.jpg", "https://creativecommons.org/licenses/by-sa/4.0"],
};
