
const apiKey = "fb2e2a3a24b82248f94c6d926b3fff2fa74456cf";

const myExercises = [
  "Jumping Jacks",
  "High Knees",
  "Butt Kicks",
  "Burpees",
  "Mountain Climbers",
  "Skaters",
  "Boxer Shuffle",
  "Plank Jacks",
  "Tuck Jumps",
  "Star Jumps"
];

async function fetchImages() {
  for (let name of myExercises) {
    try {
      const searchRes = await fetch(`https://wger.de/api/v2/exercise/search/?term=${encodeURIComponent(name)}`, {
        headers: { 'Authorization': `Token ${apiKey}` }
      });
      const searchData = await searchRes.json();

      if (searchData.suggestions && searchData.suggestions.length > 0) {
        const id = searchData.suggestions[0].data.id;
        const imgRes = await fetch(`https://wger.de/api/v2/exerciseimage/?exercise=${id}`, {
          headers: { 'Authorization': `Token ${apiKey}` }
        });
        const imgData = await imgRes.json();
        const imageUrl = (imgData.results && imgData.results.length > 0) 
          ? imgData.results[0].image 
          : "https://via.placeholder.com/300?text=Gorsel+Yok";
        console.log(`${name}: ${imageUrl}`);
      } else {
        console.log(`${name}: NOT_FOUND`);
      }
    } catch (err) {
      console.error(`${name} error:`, err);
    }
  }
}

fetchImages();
