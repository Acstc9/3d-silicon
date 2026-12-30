'use strict';
const switchingMOS=mosTransport(switchingDevice,{automaticPairs:true});
mosView(switchingDevice,switchingMOS,nmosOutput(switchingDevice,switchingMOS,deviceData));
