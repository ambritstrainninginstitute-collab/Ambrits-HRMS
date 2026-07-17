import urllib.request
import ssl

ssl_context = ssl._create_unverified_context()

url = "https://storage.googleapis.com/eas-workflows-production/logs/3bf76806-f962-4ab6-91a7-685f1c502c9a/e8df7fbb-add8-4bf7-860c-207650ea87f2/2026-05-23T18%3A36%3A54Z-c501d025-cf23-4704-9560-3815e4271815.txt?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Credential=www-production%40exponentjs.iam.gserviceaccount.com%2F20260523%2Fauto%2Fstorage%2Fgoog4_request&X-Goog-Date=20260523T183757Z&X-Goog-Expires=900&X-Goog-SignedHeaders=host&X-Goog-Signature=b1426d887755892b94ddc2de4470d49506b051bc45ae4f8b7bcf408db957922d91aceed3e0745e38649303c3557c9b98b2fddeee196e5175adedcaf26a63fa2ce15d80e246752e757a7a34458eae5b927112b63ea4f0c1017057682445bcf1a747727d97a87dc239858587b759220ffcd94f0a735d3ccd36a249db44ad7c1136f4ec34fd6a375043b8503c2bc1acd805e6d76ab2c4b2105a1a166442a5b40c4380a128432f9ee45cc4a49d21d5aeaa440ce11605c181f429e9add57dd43ac9c9b4a857b886931b3d7ca3b5249410513765a8293a047b3e47684fbe0b8693bf1519b35b4da1a1a57f8e0efb25c1a62d389268dabeb8736ad181fd67a5f105eb86"

print("Downloading Android build log...")
try:
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0'}
    )
    with urllib.request.urlopen(req, context=ssl_context) as response:
        content = response.read().decode('utf-8', errors='ignore')
        lines = content.splitlines()
        print(f"Log length: {len(lines)} lines.")
        
        # Save to file
        with open(r"c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\scratch\android_build_full.log", "w", encoding="utf-8") as f:
            f.write(content)
        
        # Print the last 60 lines
        print("Last 60 lines of log:")
        for line in lines[-60:]:
            print(line.encode('ascii', 'ignore').decode())
except Exception as e:
    print(f"Error downloading log: {e}")
