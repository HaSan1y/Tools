$ErrorActionPreference = 'Stop'

$ffmpeg = (Get-Command ffmpeg -ErrorAction Stop).Source
$outDir = Join-Path $PSScriptRoot '..\output\standard-german-copy-short-private'
$outDir = [System.IO.Path]::GetFullPath($outDir)
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$scenes = @(
    @{ Label = 'BROWSER EXTENSION LISTING COPY'; Lines = @(@{ Text = 'Natural Standard German.'; Size = 70 }, @{ Text = 'Same product facts.'; Size = 70 }) },
    @{ Label = 'FICTIONAL FOCUSNEST SAMPLE'; Lines = @(@{ Text = 'ENGLISH SOURCE'; Size = 62 }, @{ Text = 'Hide selected tabs for'; Size = 52 }, @{ Text = '15, 30, or 60 minutes.'; Size = 52 }) },
    @{ Label = 'FICTIONAL FOCUSNEST SAMPLE'; Lines = @(@{ Text = 'STANDARD GERMAN'; Size = 62 }, @{ Text = 'Blende ausgewählte Tabs'; Size = 51 }, @{ Text = '15, 30 oder 60 Minuten'; Size = 47 }, @{ Text = 'lang aus.'; Size = 47 }) },
    @{ Label = 'TEXT-ONLY SERVICE'; Lines = @(@{ Text = 'EN → Standard German'; Size = 56 }, @{ Text = 'Listing copy · up to 500 words'; Size = 43 }, @{ Text = 'One revision · no call or video'; Size = 38 }, @{ Text = 'Free sample: payhip.com/b/eD4sT'; Size = 34 }) }
)

Push-Location $outDir
try {
    $concatLines = [System.Collections.Generic.List[string]]::new()
    for ($i = 0; $i -lt $scenes.Count; $i++) {
        $number = '{0:D2}' -f ($i + 1)
        $labelName = "label-$number.txt"
        $clipName = "clip-$number.mp4"
        [System.IO.File]::WriteAllText((Join-Path $outDir $labelName), $scenes[$i].Label, $utf8NoBom)

        $font = "'C\:/Windows/Fonts/segoeuib.ttf'"
        $filterParts = [System.Collections.Generic.List[string]]::new()
        $filterParts.Add('drawbox=x=58:y=160:w=964:h=1600:color=0x26355b:t=4')
        $filterParts.Add('drawbox=x=58:y=160:w=964:h=16:color=0xff884f:t=fill')
        $filterParts.Add("drawtext=fontfile=$font`:textfile=$labelName`:fontcolor=0xffbd91`:fontsize=30`:x=(w-text_w)/2`:y=218`:expansion=none")

        $lineCount = $scenes[$i].Lines.Count
        $lineSpacing = if ($lineCount -ge 4) { 112 } else { 138 }
        $startY = [int](960 - (($lineCount - 1) * $lineSpacing / 2))
        for ($lineIndex = 0; $lineIndex -lt $lineCount; $lineIndex++) {
            $lineName = "line-$number-$lineIndex.txt"
            [System.IO.File]::WriteAllText((Join-Path $outDir $lineName), $scenes[$i].Lines[$lineIndex].Text, $utf8NoBom)
            $lineY = $startY + ($lineIndex * $lineSpacing)
            $lineSize = $scenes[$i].Lines[$lineIndex].Size
            $filterParts.Add("drawtext=fontfile=$font`:textfile=$lineName`:fontcolor=white`:fontsize=$lineSize`:x=(w-text_w)/2`:y=$lineY`:expansion=none")
        }
        $filterParts.Add('fade=t=in:st=0:d=0.25')
        $filterParts.Add('fade=t=out:st=4.75:d=0.25')
        $filter = $filterParts -join ','

        & $ffmpeg -hide_banner -loglevel error -y -f lavfi -i 'color=c=0x0b1024:s=1080x1920:r=30:d=5' -vf $filter -an -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -r 30 -t 5 -movflags +faststart $clipName
        if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed while rendering scene $number." }
        $concatLines.Add("file '$clipName'")
    }

    [System.IO.File]::WriteAllLines((Join-Path $outDir 'clips.txt'), $concatLines, $utf8NoBom)
    & $ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i 'clips.txt' -c copy -movflags +faststart 'standard-german-copy-demo-short-private.mp4'
    if ($LASTEXITCODE -ne 0) { throw 'FFmpeg failed while joining the rendered scenes.' }

    $description = @'
Fictional before-and-after example of English-to-Standard-German browser-extension store copy. FocusNest and the example features are invented; this is not client work or a product review.

Text-only service details: https://payhip.com/b/anX7z
Free fictional sample: https://payhip.com/b/eD4sT

Up to 500 English source words, one revision, three-business-day target after a complete brief. No call or video meeting. Current price is shown on the service page.
'@
    [System.IO.File]::WriteAllText((Join-Path $outDir 'description-private.txt'), $description, $utf8NoBom)

    Get-Item -LiteralPath (Join-Path $outDir 'standard-german-copy-demo-short-private.mp4') | Select-Object FullName, Length
}
finally {
    Pop-Location
}
