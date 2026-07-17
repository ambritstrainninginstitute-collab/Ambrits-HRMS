import urllib.request
import ssl

url = "https://storage.googleapis.com/eas-workflows-production/logs/3bf76806-f962-4ab6-91a7-685f1c502c9a/e8df7fbb-add8-4bf7-860c-207650ea87f2/2026-05-23T18%3A36%3A54Z-c501d025-cf23-4704-9560-3815e4271815.txt?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Credential=www-production%40exponentjs.iam.gserviceaccount.com%2F20260523%2Fauto%2Fstorage%2Fgoog4_request&X-Goog-Date=20260523T185653Z&X-Goog-Expires=900&X-Goog-SignedHeaders=host&X-Goog-Signature=ad8328506d0143820ff26ecab436aca02b90c4e5d124785a57f2ff532b13b3d7770ce09eeb86c23b4b2db37ba2ddb1951c2a004ab76e317c1f194b8011458c4d0bd590197e89b840da2372fde7d5e92f735b9dfe36b72885329a8dee01019fd46da718a1d332b19992ff9adddcc53b693a8b1bf7896a55cccaf448a68a84622bc8b81a8ad922c49ff95dca099cb2d15728dd318c01bd534d93df4499d0cbbf1f561cd36f69429cf8ecc0eed0444100d86e254505e3666d9e2fef5df15273d5d5001d0e6277bfdab88daf744ef96e912665df8476ada8d4b51e3266ab5a03dd68d79fac5e6362775cbb37fda1507e3a63f08ea29a376be8d712a51dc61abb15ae"

ssl_context = ssl._create_unverified_context()

try:
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'Mozilla/5.0'}
    )
    with urllib.request.urlopen(req, context=ssl_context) as response:
        headers = response.info()
        print("Headers:")
        for k, v in headers.items():
            print(f"  {k}: {v}")
            
        content_bytes = response.read()
        print(f"\nDownloaded {len(content_bytes)} bytes.")
        print(f"First 50 bytes (hex): {content_bytes[:50].hex()}")
        print(f"First 50 bytes (raw): {content_bytes[:50]}")
except Exception as e:
    print(f"Error: {e}")
